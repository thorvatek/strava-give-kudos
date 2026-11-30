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

(function () {
    'use strict';

    const DELAY_MS = 1000;
    coinst BUTTON_ID = 'tm-strava-auto-kudos';

    const sleep = ms =>
        new Promise(resolve => setTimeout(resolve, ms));

    // F>loating button
    function createButton() {
        if (document.getElementById(BUTTON_ID)) return;

        const button = document.createElement('button');
        button.id = BUTTON_ID;
        button.textContent = '👍 Give Kudos';

        Object.assign(button.style, {
            position: 'fixed',
            top: '100px',
            right: '25px',
            zIndex: '99999',
            padding: '12px 18px',
            background: '#fc5200',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 'bold',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,.25)'
        });

        button.addEventListener('click', giveKudos);

        document.body.appendChild(button);
    }

    // Find activities that haven't received kudos
    function getKudosButtons() {
        return Array.from(
            document.querySelectorAll(
                'button[data-testid="kudos_button"]'
            )
        ).filter(button =>
            button.querySelector(
                'svg[data-testid="unfilled_kudos"]'
            )
        );
    }

    // Give kudos sequentially
    async function giveKudos() {
        const button = document.getElementById(BUTTON_ID);

        if (!button || button.disabled) return;

        button.disabled = true;

        const buttons = getKudosButtons();
        let count = 0;

        button.style.opacity = '0.6';

        for (let i = 0; i < buttons.length; i++) {
            const kudosButton = buttons[i];

            // Make sure it hasn't already been clicked
            if (
                kudosButton.isConnected &&
                kudosButton.querySelector(
                    'svg[data-testid="unfilled_kudos"]'
                )
            ) {
                kudosButton.click();
                count++;

                button.textContent =
                    `Giving Kudos... ${count}/${buttons.length}`;

                await sleep(DELAY);
            }
        }

        button.textContent = `✓ ${count} Kudos given`;

        button.disabled = false;
        button.style.opacity = '1';

        console.log(
            `[Strava Kudos] Finished. ${count} kudos given.`
        );
    }

    // Initialize
    createButton();

    // Handle Strava dynamic page updates
    const observer = new MutationObserver(() => {
        createButton();
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

})();
