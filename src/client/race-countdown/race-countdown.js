import { connectSocket } from '../shared/socket.js';
import { formatTime } from '../shared/utils.js';
import { setupFullscreenButton } from '../shared/fullscreen.js';

setupFullscreenButton('fullscreen-btn');

const socket = connectSocket('display', null);
const timerEl = document.getElementById('timer');

socket.on('timer:update', ({ remaining }) => {
    timerEl.textContent = formatTime(remaining);
});