# Strava :: Give Kudos

A Tampermonkey userscript that automatically gives kudos to activities in your Strava dashboard while scrolling through the entire feed.

The script processes activities sequentially with a **1-second delay between kudos**, automatically loads more activities by scrolling, and stops when it determines that there are no more activities to process.

## Features

- Automatically gives kudos to activities in the Strava dashboard
- Scrolls through the feed automatically
- Detects newly loaded activities
- Processes kudos sequentially
- Maintains a 1-second delay between clicks
- Prevents the same DOM element from being processed twice
- Displays progress directly on the control button
- Stops automatically when the feed appears to be exhausted
- No jQuery dependency
- No external JavaScript dependencies
- Handles errors without leaving the control permanently disabled

## Requirements

- A modern web browser such as:
  - Google Chrome
  - Microsoft Edge
  - Mozilla Firefox
  - Safari with a compatible userscript manager
- Tampermonkey or another compatible userscript manager
- A Strava account

## Installation

### 1. Install Tampermonkey

Install the Tampermonkey browser extension for your browser.

### 2. Create the userscript

Open the Tampermonkey dashboard and create a new script.

Delete the default template and paste the contents of:

```text
strava-give-kudos.user.js
```

### 3. Save the script

Save the userscript and make sure it is enabled.

### 4. Open Strava

Navigate to:

```text
https://www.strava.com/dashboard
```

A **Give Kudos** button should appear in the Strava navigation area.

## Usage

1. Open your Strava dashboard.
2. Click **Give Kudos**.
3. The script scans the currently loaded activities.
4. It clicks available kudos buttons one at a time.
5. It waits 1 second before processing the next activity.
6. When there are no more available buttons, it scrolls down.
7. Strava loads additional activities.
8. The script scans the newly loaded activities.
9. The process continues until no new activities appear after several scroll attempts.

The button displays progress while the script is running, for example:

```text
Giving Kudos... 12
```

When finished:

```text
12 Kudos Given
```

After a short delay, the button returns to:

```text
Give Kudos
```

## Configuration

The main configuration values are near the top of the script:

```javascript
const DELAY_MS = 1000;
const SCROLL_STEP = Math.max(500, Math.floor(window.innerHeight * 0.8));
const LOAD_WAIT_MS = 1500;
const MAX_EMPTY_SCROLLS = 4;
```

### `DELAY_MS`

Controls the delay between kudos.

Default:

```javascript
const DELAY_MS = 1000;
```

This means the script waits one second between clicks.

For example, two seconds:

```javascript
const DELAY_MS = 2000;
```

### `SCROLL_STEP`

Controls how far the page moves when looking for additional activities.

The default is approximately 80% of the browser viewport height.

### `LOAD_WAIT_MS`

Controls how long the script waits after scrolling before checking for newly loaded activities.

Default:

```javascript
const LOAD_WAIT_MS = 1500;
```

If activities load slowly, increase this value:

```javascript
const LOAD_WAIT_MS = 3000;
```

### `MAX_EMPTY_SCROLLS`

Controls how many consecutive scrolls can occur without detecting new activities before the script stops.

Default:

```javascript
const MAX_EMPTY_SCROLLS = 4;
```

Increasing this value makes the script more persistent when loading is slow, but also increases the time it may spend checking the end of the feed.

## How It Works

The script does not collect all kudos buttons just once.

Instead, it continuously performs this process:

```text
        ┌──────────────────┐
        │Find kudos buttons│
        └────────┬─────────┘
                 │
                 ▼
        ┌──────────────────┐
        │Button available? │
        └───────┬───────┬──┘
                │Yes    │No
                ▼       ▼
          ┌─────────┐ ┌──────────────┐
          │ Click   │ │ Scroll down  │
          │ button  │ └──────┬───────┘
          └────┬────┘        │
               │             ▼
               │       ┌─────────────┐
               │       │ Wait for    │
               │       │ new content │
               │       └──────┬──────┘
               │              │
               └───────┬──────┘
                       ▼
                 Scan again
```

This approach is more suitable for Strava's dynamically loaded dashboard than taking a single snapshot of the page.

## Duplicate Protection

The script uses a `WeakSet` to remember buttons it has already processed:

```javascript
const processedButtons = new WeakSet();
```

Before clicking a button, it checks whether that DOM element has already been processed.

This prevents repeated clicks on the same activity while the script is running.

## End-of-Feed Detection

The script cannot know with absolute certainty that Strava has reached the end of the feed.

Instead, it uses a heuristic:

1. Look for available kudos buttons.
2. If none exist, scroll down.
3. Wait for additional content.
4. Check whether the number of activities increased.
5. Repeat.
6. Stop after `MAX_EMPTY_SCROLLS` consecutive attempts produce no new activities.

By default, the script stops after four unsuccessful scroll attempts.

## Limitations

### Strava UI changes

The script relies on Strava's current DOM structure, particularly:

```html
button[data-testid="kudos_button"]
```

If Strava changes this element or its `data-testid`, the script may stop finding kudos buttons.

The selector is intentionally isolated inside:

```javascript
function getKudoButtons()
```

so it can be updated easily if Strava changes its interface.

### Click does not guarantee server success

The script currently considers a kudo successful when the button's `.click()` method is executed.

It does **not** directly verify that Strava's server accepted the request.

Consequently, the final counter means:

> Number of kudos buttons the script attempted to click.

It does not necessarily mean:

> Number of kudos requests confirmed by Strava.

### Slow loading

The default loading wait is 1.5 seconds:

```javascript
const LOAD_WAIT_MS = 1500;
```

If Strava or your network is slow, the script may reach the end-of-feed condition prematurely.

Increasing this to 2500–3000 ms can help.

### Activities already given kudos

The script ignores the "View all kudos" button, but Strava's UI can change over time.

The exact behavior for activities where you have already given kudos depends on the current Strava DOM.

### Infinite or continuously changing feeds

The script assumes the feed eventually stops producing new activities.

If Strava continuously inserts or refreshes content, the script may continue running longer than expected.

## Troubleshooting

### "Give Kudos" does not appear

Check that:

- Tampermonkey is enabled.
- The script is enabled.
- You are on the Strava dashboard.
- The browser console does not show an error.

The script expects this navigation element:

```javascript
.user-nav
```

If Strava changes its navigation markup, the button may no longer be inserted.

### The script says "No Kudos" / does nothing

Open the browser developer console and check whether Strava's kudos buttons still use:

```javascript
button[data-testid="kudos_button"]
```

If Strava has changed the selector, update `getKudoButtons()`.

### It stops before reaching the bottom

Try increasing:

```javascript
const LOAD_WAIT_MS = 1500;
```

to:

```javascript
const LOAD_WAIT_MS = 3000;
```

You can also increase:

```javascript
const MAX_EMPTY_SCROLLS = 4;
```

to:

```javascript
const MAX_EMPTY_SCROLLS = 6;
```

### It scrolls too quickly

Increase:

```javascript
const LOAD_WAIT_MS = 1500;
```

For example:

```javascript
const LOAD_WAIT_MS = 2500;
```

### The script gets stuck

Clicking the browser's page reload or stopping the userscript will terminate the current run.

The script also has error handling that restores the **Give Kudos** button if an exception occurs.

## Safety and Account Considerations

This script automates interactions with Strava's website.

Use it responsibly and review Strava's current Terms of Service and applicable automation rules before using it.

The script intentionally uses a 1-second delay between interactions rather than rapidly clicking every button at once.

The script does not make direct API requests and does not attempt to bypass authentication, rate limits, or other access controls.

## Version History

### v0.3

- Added automatic scrolling
- Added detection of newly loaded activities
- Added repeated feed scanning
- Added duplicate DOM-button protection
- Added configurable loading delay
- Added configurable end-of-feed detection
- Removed jQuery
- Removed external dependencies
- Improved error handling
- Added progress reporting

### v0.2

- Removed jQuery dependency
- Removed unused notification library
- Added improved button state management
- Added error handling
- Added duplicate-processing protection

### v0.1

Initial version.

## Future Improvements

Potential improvements for a future version include:

- Confirming that each kudo was actually accepted by Strava
- Using `MutationObserver` to detect newly inserted activities
- Better identification of activities that already have your kudo
- More reliable end-of-feed detection
- Pause/resume functionality
- A configurable random delay
- A configurable maximum number of kudos per run
- A progress indicator showing processed vs. discovered activities
- A stop/cancel button
- Persistent statistics between runs

## License

This project is provided as-is for personal use.

No warranty is provided regarding compatibility with future versions of Strava, Tampermonkey, or supported browsers.
```
