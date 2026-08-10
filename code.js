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
    const SCROLL_STEP = Math.max(500, Math.floor(window.innerHeight * 0.8));
    const LOAD_WAIT_MS = 1500;
    const MAX_EMPTY_SCROLLS = 4;

    let running = false;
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

            if (title === 'View all kudos') {
                return false;
            }

            if (button.disabled) {
                return false;
            }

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
    // Give Kudos button
    // -------------------------------------------------------------------------

    function createControl() {
        const button = document.createElement('button');

        button.className = 'gjAutoKudos';
        button.type = 'button';
        button.title = 'Give kudos through the entire feed';

        // Thumbs-up icon + text.
        button.innerHTML = `
            <span class="gjAutoKudosIcon" aria-hidden="true">👍</span>
            <span class="gjAutoKudosText">Give Kudos</span>
        `;

        // Match the size/appearance of Strava's "Give a Gift" button.
        Object.assign(button.style, {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '7px',

            height: '44px',
            minHeight: '44px',

            padding: '0 16px',

            boxSizing: 'border-box',

            border: '1px solid #fc4c02',
            borderRadius: '4px',

            background: '#ffffff',
            color: '#fc4c02',

            fontFamily: 'inherit',
            fontSize: '14px',
            fontWeight: '600',
            lineHeight: '1',

            whiteSpace: 'nowrap',

            cursor: 'pointer',

            transition: 'background-color 120ms ease, color 120ms ease, opacity 120ms ease',

            marginLeft: '8px'
        });

        // Hover effect.
        button.addEventListener('mouseenter', () => {
            if (!button.disabled) {
                button.style.background = '#fff4ef';
            }
        });

        button.addEventListener('mouseleave', () => {
            if (!button.disabled) {
                button.style.background = '#ffffff';
            }
        });

        return button;
    }

    function updateControl(button, text, disabled = false) {
        const textElement = button.querySelector('.gjAutoKudosText');

        if (textElement) {
            textElement.textContent = text;
        }

        button.title = text;
        button.disabled = disabled;

        button.style.opacity = disabled ? '0.55' : '1';
        button.style.pointerEvents = disabled ? 'none' : 'auto';
        button.style.cursor = disabled ? 'default' : 'pointer';

        if (!disabled) {
            button.style.background = '#ffffff';
            button.style.color = '#fc4c02';
        }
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
            updateControl(
                control,
                'Starting...',
                true
            );

            while (true) {

                // -------------------------------------------------------------
                // Find currently available kudos buttons.
                // -------------------------------------------------------------

                const buttons = getKudoButtons();

                if (buttons.length > 0) {
                    emptyScrolls = 0;

                    for (const button of buttons) {

                        if (!document.contains(button) || button.disabled) {
                            processedButtons.add(button);
                            continue;
                        }

                        processedButtons.add(button);

                        button.click();
                        kudosGiven++;

                        updateControl(
                            control,
                            `Giving Kudos... ${kudosGiven}`,
                            true
                        );

                        // Keep the 1-second delay.
                        await sleep(DELAY_MS);
                    }

                    // Scan again for dynamically inserted activities.
                    continue;
                }

                // -------------------------------------------------------------
                // Nothing available — scroll for more activities.
                // -------------------------------------------------------------

                updateControl(
                    control,
                    `Looking for more... (${kudosGiven})`,
                    true
                );

                const loadedMore = await scrollForMoreActivities();

                if (loadedMore) {
                    emptyScrolls = 0;
                    continue;
                }

                emptyScrolls++;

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

            await sleep(2500);

            updateControl(
                control,
                'Give Kudos'
            );

        } catch (error) {
            console.error('[Strava Kudos]', error);

            updateControl(
                control,
                `Error (${kudosGiven})`
            );

            await sleep(3000);

            updateControl(
                control,
                'Give Kudos'
            );

        } finally {
            running = false;
        }
    }

    // -------------------------------------------------------------------------
    // Initialization
    // -------------------------------------------------------------------------

    function init() {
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
