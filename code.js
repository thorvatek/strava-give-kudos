// ==UserScript==
// @name         Strava :: Give Kudos v0.3
// @description  Automatically scroll through the Strava feed and give kudos
//               to newly loaded activities with a 1-second delay.
// @match        https://www.strava.com/dashboard
// @match        https://www.strava.com/dashboard/*
// @match        https://www.strava.com/dashboard?*
// @version      0.3
// @grant        none
// ==/UserScript==

(() => {
    'use strict';

    const DELAY_MS = 1000;

    // How far to scroll when looking for more activities.
    const SCROLL_STEP = Math.max(500, Math.floor(window.innerHeight * 0.8));

    // Time to wait after scrolling for Strava to load more content.
    const LOAD_WAIT_MS = 1500;

    // Maximum number of consecutive scrolls that produce no new activities
    // before we assume we've reached the end of the feed.
    const MAX_EMPTY_SCROLLS = 4;

    let running = false;

    // Keep track of buttons we have already attempted.
    // WeakSet is ideal because it does not prevent removed DOM elements
    // from being garbage-collected.
    const processedButtons = new WeakSet();

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    const sleep = ms =>
        new Promise(resolve => setTimeout(resolve, ms));

    function getKudoButtons() {
        return [
            ...document.querySelectorAll(
                'button[data-testid="kudos_button"]'
            )
        ].filter(button => {
            const title = (button.getAttribute('title') || '').trim();

            // Ignore "View all kudos".
            if (title === 'View all kudos') {
                return false;
            }

            // Ignore buttons that cannot currently be clicked.
            if (button.disabled) {
                return false;
            }

            // Ignore buttons already processed by this script.
            if (processedButtons.has(button)) {
                return false;
            }

            return true;
        });
    }

    function getActivityCount() {
        return document.querySelectorAll(
            'button[data-testid="kudos_button"]'
        ).length;
    }

    // -------------------------------------------------------------------------
    // UI
    // -------------------------------------------------------------------------

    function createControl() {
        const button = document.createElement('button');

        button.className = 'gjAutoKudos';
        button.type = 'button';
        button.textContent = 'Give Kudos';
        button.title = 'Give kudos through the entire feed';

        Object.assign(button.style, {
            marginLeft: '10px',
            cursor: 'pointer'
        });

        return button;
    }

    function updateControl(button, text, disabled = false) {
        button.textContent = text;
        button.title = text;
        button.disabled = disabled;
        button.style.opacity = disabled ? '0.5' : '1';
        button.style.pointerEvents = disabled ? 'none' : 'auto';
    }

    // -------------------------------------------------------------------------
    // Scrolling
    // -------------------------------------------------------------------------

    async function scrollForMoreActivities() {
        const before = getActivityCount();

        window.scrollBy({
            top: SCROLL_STEP,
            behavior: 'smooth'
        });

        await sleep(LOAD_WAIT_MS);

        const after = getActivityCount();

        return after > before;
    }

    // -------------------------------------------------------------------------
    // Main operation
    // -------------------------------------------------------------------------

    async function giveKudos(control) {
        if (running) {
            return;
        }

        running = true;

        let kudosGiven = 0;
        let emptyScrolls = 0;

        try {
            updateControl(control, 'Starting...', true);

            while (true) {

                // -------------------------------------------------------------
                // First priority: process any currently available buttons.
                // -------------------------------------------------------------

                const buttons = getKudoButtons();

                if (buttons.length > 0) {
                    emptyScrolls = 0;

                    for (const button of buttons) {

                        // Make sure it still exists and is clickable.
                        if (!document.contains(button) || button.disabled) {
                            processedButtons.add(button);
                            continue;
                        }

                        // Mark before clicking so the same element cannot
                        // accidentally be processed twice.
                        processedButtons.add(button);

                        button.click();
                        kudosGiven++;

                        updateControl(
                            control,
                            `Giving Kudos... ${kudosGiven}`,
                            true
                        );

                        // Required 1-second delay.
                        await sleep(DELAY_MS);
                    }

                    // Scan again immediately. Newly loaded/dynamic buttons
                    // may already be available.
                    continue;
                }

                // -------------------------------------------------------------
                // No currently available buttons.
                //
                // Scroll down and give Strava time to load more activities.
                // -------------------------------------------------------------

                updateControl(
                    control,
                    `Looking for more... (${kudosGiven} given)`,
                    true
                );

                const loadedMore = await scrollForMoreActivities();

                if (loadedMore) {
                    emptyScrolls = 0;
                    continue;
                }

                emptyScrolls++;

                // If several scroll attempts produce no new activities,
                // consider the feed exhausted.
                if (emptyScrolls >= MAX_EMPTY_SCROLLS) {
                    break;
                }
            }

            // -------------------------------------------------------------
            // Finished
            // -------------------------------------------------------------

            updateControl(
                control,
                `${kudosGiven} Kudos Given`
            );

            // Leave the page at the bottom of the feed.
            // Change to window.scrollTo({ top: 0 }) if you prefer returning
            // to the top automatically.

            await sleep(2500);

            updateControl(control, 'Give Kudos');

        } catch (error) {
            console.error('[Strava Kudos]', error);

            updateControl(
                control,
                `Error (${kudosGiven} given)`
            );

            await sleep(3000);

            updateControl(control, 'Give Kudos');

        } finally {
            running = false;
        }
    }

    // -------------------------------------------------------------------------
    // Initialization
    // -------------------------------------------------------------------------

    function init() {
        // Don't create the control twice.
        if (document.querySelector('.gjAutoKudos')) {
            return;
        }

        const nav = document.querySelector('.user-nav');

        if (!nav) {
            console.warn(
                '[Strava Kudos] Could not find .user-nav'
            );
            return;
        }

        const control = createControl();

        control.addEventListener('click', () => {
            giveKudos(control);
        });

        nav.prepend(control);
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            init,
            { once: true }
        );
    } else {
        init();
    }
})();
