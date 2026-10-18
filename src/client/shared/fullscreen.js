// Public displays need a button to go full screen (per the spec).
// Call setupFullscreenButton with the id of that button on page load.
export function setupFullscreenButton(buttonId) {
    const button = document.getElementById(buttonId);
    if (!button) {
        return;
    }

    button.addEventListener("click", () => {
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        }
    });
}
