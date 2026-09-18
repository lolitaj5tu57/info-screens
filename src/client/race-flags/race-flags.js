import { connectSocket } from '../shared/socket.js';
import { setupFullscreenButton } from '../shared/fullscreen.js';

const MODE_CLASSES = {
    Safe: 'flag-safe',
    Hazard: 'flag-hazard',
    Danger: 'flag-danger',
    Finish: 'flag-finish',
};

setupFullscreenButton('fullscreen-btn');

const socket = connectSocket('display');
const flagEl = document.getElementById('flag');

socket.on('race:state', ({ mode }) => {
    flagEl.className = MODE_CLASSES[mode] || '';
});