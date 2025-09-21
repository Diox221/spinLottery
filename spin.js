// Application state
const state = {
    participants: [],
    winners: [],
    currentTheme: 'light',
    isSpinning: false,
    soundsEnabled: true,
    animationsEnabled: true,
    rotationSpeed: 5
};

// DOM Elements
const elements = {
    participantForm: document.getElementById('addParticipantForm'),
    participantInput: document.getElementById('participantName'),
    participantsList: document.getElementById('participantsList'),
    participantCount: document.getElementById('participantCount'),
    winnersList: document.getElementById('winnersList'),
    spinButton: document.getElementById('spinButton'),
    resetButton: document.getElementById('resetButton'),
    themeToggle: document.getElementById('themeToggle'),
    csvFileInput: document.getElementById('csvFileInput'),
    importCsvBtn: document.getElementById('importCsvBtn'),
    exportResultsBtn: document.getElementById('exportResultsBtn'),
    shareResultsBtn: document.getElementById('shareResultsBtn'),
    soundToggle: document.getElementById('soundToggle'),
    animationsToggle: document.getElementById('animationsToggle'),
    rotationSpeed: document.getElementById('rotationSpeed'),
    rouletteCanvas: document.getElementById('rouletteCanvas'),
    confettiCanvas: document.getElementById('confettiCanvas'),
    helpBtn: document.getElementById('helpBtn')
};

// Roulette variables
let rouletteCtx;
let rotation = 0;
let spinningAnimation = null;
let currentSegment = 0;

// Initialize the application
function init() {
    setupEventListeners();
    loadFromLocalStorage();
    updateUI();
    setupRoulette();
    setupConfetti();
}

// Set up event listeners
function setupEventListeners() {
    // Form submission
    elements.participantForm.addEventListener('submit', addParticipant);
    
    // Buttons
    elements.spinButton.addEventListener('click', spinRoulette);
    elements.resetButton.addEventListener('click', resetApplication);
    elements.importCsvBtn.addEventListener('click', () => elements.csvFileInput.click());
    elements.csvFileInput.addEventListener('change', importFromCSV);
    elements.exportResultsBtn.addEventListener('click', exportResults);
    elements.shareResultsBtn.addEventListener('click', shareResults);
    elements.helpBtn.addEventListener('click', showHelp);
    
    // Theme toggle
    elements.themeToggle.addEventListener('click', toggleTheme);
    
    // Settings toggles
    elements.soundToggle.addEventListener('change', (e) => {
        state.soundsEnabled = e.target.checked;
        saveToLocalStorage();
    });
    
    elements.animationsToggle.addEventListener('change', (e) => {
        state.animationsEnabled = e.target.checked;
        saveToLocalStorage();
    });
    
    elements.rotationSpeed.addEventListener('input', (e) => {
        state.rotationSpeed = parseInt(e.target.value);
        saveToLocalStorage();
    });
}

// Set up the roulette
function setupRoulette() {
    rouletteCtx = elements.rouletteCanvas.getContext('2d');
    drawRoulette();
}

// Set up confetti canvas
function setupConfetti() {
    elements.confettiCanvas.width = window.innerWidth;
    elements.confettiCanvas.height = window.innerHeight;
    
    window.addEventListener('resize', () => {
        elements.confettiCanvas.width = window.innerWidth;
        elements.confettiCanvas.height = window.innerHeight;
    });
}

// Draw the roulette
function drawRoulette() {
    const width = elements.rouletteCanvas.width;
    const height = elements.rouletteCanvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(centerX, centerY) - 10;
    
    // Clear canvas
    rouletteCtx.clearRect(0, 0, width, height);
    
    // Draw segments
    if (state.participants.length > 0) {
        const segmentAngle = (2 * Math.PI) / state.participants.length;
        
        state.participants.forEach((participant, index) => {
            const startAngle = index * segmentAngle + rotation;
            const endAngle = (index + 1) * segmentAngle + rotation;
            
            // Draw segment
            rouletteCtx.beginPath();
            rouletteCtx.moveTo(centerX, centerY);
            rouletteCtx.arc(centerX, centerY, radius, startAngle, endAngle);
            rouletteCtx.closePath();
            
            // Color based on index
            const hue = (index * 360 / state.participants.length) % 360;
            rouletteCtx.fillStyle = `hsl(${hue}, 70%, 60%)`;
            rouletteCtx.fill();
            
            // Add stroke
            rouletteCtx.strokeStyle = 'white';
            rouletteCtx.lineWidth = 2;
            rouletteCtx.stroke();
            
            // Add text
            rouletteCtx.save();
            rouletteCtx.translate(centerX, centerY);
            rouletteCtx.rotate(startAngle + segmentAngle / 2);
            rouletteCtx.textAlign = 'right';
            rouletteCtx.fillStyle = 'white';
            rouletteCtx.font = '14px Arial';
            
            // Truncate text if too long
            const maxTextLength = 10;
            const displayText = participant.name.length > maxTextLength 
                ? participant.name.substring(0, maxTextLength) + '...' 
                : participant.name;
                
            rouletteCtx.fillText(displayText, radius - 15, 5);
            rouletteCtx.restore();
        });
    } else {
        // Draw empty roulette
        rouletteCtx.beginPath();
        rouletteCtx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        rouletteCtx.fillStyle = '#f0f0f0';
        rouletteCtx.fill();
        rouletteCtx.strokeStyle = '#ccc';
        rouletteCtx.lineWidth = 2;
        rouletteCtx.stroke();
        
        // Add text
        rouletteCtx.textAlign = 'center';
        rouletteCtx.fillStyle = '#999';
        rouletteCtx.font = '16px Arial';
        rouletteCtx.fillText('Ajoutez des participants', centerX, centerY);
    }
    
    // Draw center circle
    rouletteCtx.beginPath();
    rouletteCtx.arc(centerX, centerY, radius * 0.1, 0, 2 * Math.PI);
    rouletteCtx.fillStyle = 'white';
    rouletteCtx.fill();
    rouletteCtx.strokeStyle = '#ccc';
    rouletteCtx.lineWidth = 2;
    rouletteCtx.stroke();
}

// Add a participant
function addParticipant(e) {
    e.preventDefault();
    
    const name = elements.participantInput.value.trim();
    if (!name) return;
    
    // Check for duplicates
    if (state.participants.some(p => p.name.toLowerCase() === name.toLowerCase())) {
        showNotification('Ce participant existe déjà!', 'warning');
        return;
    }
    
    const participant = {
        id: Date.now(),
        name: name,
        dateAdded: new Date().toISOString()
    };
    
    state.participants.push(participant);
    elements.participantInput.value = '';
    
    updateUI();
    saveToLocalStorage();
    showNotification('Participant ajouté avec succès!', 'success');
}

// Remove a participant
function removeParticipant(id) {
    state.participants = state.participants.filter(p => p.id !== id);
    updateUI();
    saveToLocalStorage();
    showNotification('Participant supprimé', 'info');
}

// Import from CSV
function importFromCSV(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(event) {
        const csvData = event.target.result;
        const lines = csvData.split('\n');
        let importedCount = 0;
        
        lines.forEach(line => {
            const name = line.trim();
            if (name && !state.participants.some(p => p.name.toLowerCase() === name.toLowerCase())) {
                state.participants.push({
                    id: Date.now() + Math.random(),
                    name: name,
                    dateAdded: new Date().toISOString()
                });
                importedCount++;
            }
        });
        
        updateUI();
        saveToLocalStorage();
        showNotification(`${importedCount} participants importés avec succès!`, 'success');
        
        // Reset file input
        elements.csvFileInput.value = '';
    };
    
    reader.readAsText(file);
}

// Spin the roulette
function spinRoulette() {
    if (state.isSpinning || state.participants.length === 0) return;
    
    state.isSpinning = true;
    elements.spinButton.disabled = true;
    
    // Determine winner index
    const winnerIndex = Math.floor(Math.random() * state.participants.length);
    const winner = state.participants[winnerIndex];
    
    // Calculate rotation (multiple full rotations plus offset to winning segment)
    const segmentAngle = (2 * Math.PI) / state.participants.length;
    const extraRotations = 5 + Math.random() * 3; // 5-8 extra rotations
    const targetRotation = extraRotations * 2 * Math.PI + (winnerIndex * segmentAngle);
    
    // Animate the spin
    const startRotation = rotation;
    const startTime = performance.now();
    const duration = 3000 + (state.rotationSpeed * 500); // 3-8 seconds based on speed setting
    
    function animateSpin(currentTime) {
        const elapsedTime = currentTime - startTime;
        const progress = Math.min(elapsedTime / duration, 1);
        
        // Easing function (easeOutCubic)
        const easing = 1 - Math.pow(1 - progress, 3);
        
        rotation = startRotation + (targetRotation * easing);
        
        drawRoulette();
        
        if (progress < 1) {
            spinningAnimation = requestAnimationFrame(animateSpin);
        } else {
            // Animation complete
            finishSpin(winner);
        }
    }
    
    spinningAnimation = requestAnimationFrame(animateSpin);
    
    // Play spin sound if enabled
    if (state.soundsEnabled) {
        // In a real implementation, you would use Howler.js here
        console.log("Playing spin sound");
    }
}

// Finish the spin and show winner
function finishSpin(winner) {
    state.isSpinning = false;
    
    // Add to winners
    state.winners.unshift({
        ...winner,
        winDate: new Date().toISOString()
    });
    
    // Update UI
    updateUI();
    saveToLocalStorage();
    
    // Show winner with confetti
    showWinner(winner);
    
    // Re-enable spin button if there are still participants
    if (state.participants.length > 0) {
        elements.spinButton.disabled = false;
    }
}

// Show winner with confetti
function showWinner(winner) {
    // Show SweetAlert popup
    Swal.fire({
        title: 'Félicitations!',
        html: `<h3 class="text-success">${winner.name}</h3> a gagné!`,
        icon: 'success',
        confirmButtonText: 'Super!',
        background: getComputedStyle(document.documentElement).getPropertyValue('--card-bg'),
        color: getComputedStyle(document.documentElement).getPropertyValue('--text-color'),
        customClass: {
            popup: 'animated zoomIn'
        }
    });
    
    // Launch confetti if animations enabled
    if (state.animationsEnabled) {
        launchConfetti();
    }
    
    // Play win sound if enabled
    if (state.soundsEnabled) {
        // In a real implementation, you would use Howler.js here
        console.log("Playing win sound");
    }
}

// Launch confetti animation
function launchConfetti() {
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };
    
    function randomInRange(min, max) {
        return Math.random() * (max - min) + min;
    }
    
    const interval = setInterval(function() {
        const timeLeft = animationEnd - Date.now();
        
        if (timeLeft <= 0) {
            return clearInterval(interval);
        }
        
        const particleCount = 50 * (timeLeft / duration);
        
        // Launch confetti from the left edge
        confetti({
            ...defaults,
            particleCount,
            origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
        });
        
        // Launch confetti from the right edge
        confetti({
            ...defaults,
            particleCount,
            origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
        });
    }, 250);
}

// Export results to CSV
function exportResults() {
    if (state.winners.length === 0) {
        showNotification('Aucun résultat à exporter!', 'warning');
        return;
    }
    
    let csvContent = "Gagnant,Date de gain\n";
    state.winners.forEach(winner => {
        csvContent += `${winner.name},${new Date(winner.winDate).toLocaleDateString()}\n`;
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, `resultats-luckyspin-${new Date().toISOString().slice(0, 10)}.csv`);
    
    showNotification('Résultats exportés avec succès!', 'success');
}

// Share results via QR code
function shareResults() {
    if (state.winners.length === 0) {
        showNotification('Aucun résultat à partager!', 'warning');
        return;
    }
    
    // Create shareable content
    const shareContent = state.winners.map(winner => 
        `${winner.name} - ${new Date(winner.winDate).toLocaleDateString()}`
    ).join('\n');
    
    // Create QR code
    const qrElement = document.getElementById('qrcode');
    qrElement.innerHTML = '';
    
    new QRCode(qrElement, {
        text: shareContent,
        width: 200,
        height: 200,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('qrCodeModal'));
    modal.show();
}

// Toggle theme
function toggleTheme() {
    const themes = ['light', 'dark', 'party', 'casino'];
    const currentIndex = themes.indexOf(state.currentTheme);
    const nextIndex = (currentIndex + 1) % themes.length;
    
    state.currentTheme = themes[nextIndex];
    document.body.setAttribute('data-theme', state.currentTheme);
    
    // Update theme toggle icon
    const icon = elements.themeToggle.querySelector('i');
    if (state.currentTheme === 'dark' || state.currentTheme === 'casino') {
        icon.className = 'fas fa-sun';
    } else {
        icon.className = 'fas fa-moon';
    }
    
    saveToLocalStorage();
    showNotification(`Thème ${state.currentTheme} activé`, 'info');
}

// Reset application
function resetApplication() {
    Swal.fire({
        title: 'Êtes-vous sûr?',
        text: "Tous les participants et l'historique seront effacés!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Oui, réinitialiser!',
        cancelButtonText: 'Annuler',
        background: getComputedStyle(document.documentElement).getPropertyValue('--card-bg'),
        color: getComputedStyle(document.documentElement).getPropertyValue('--text-color')
    }).then((result) => {
        if (result.isConfirmed) {
            state.participants = [];
            state.winners = [];
            rotation = 0;
            
            updateUI();
            drawRoulette();
            saveToLocalStorage();
            
            Swal.fire(
                'Réinitialisé!',
                'L\'application a été réinitialisée.',
                'success'
            );
        }
    });
}

// Show help
function showHelp() {
    Swal.fire({
        title: 'Comment utiliser LuckySpin',
        html: `
            <ol class="text-start">
                <li>Ajoutez des participants manuellement ou importez un fichier CSV</li>
                <li>Cliquez sur "Lancer la roulette" pour tirer au sort un gagnant</li>
                <li>Les résultats sont sauvegardés automatiquement</li>
                <li>Utilisez le bouton de thème pour changer l'apparence</li>
                <li>Exportez ou partagez les résultats via les boutons dédiés</li>
            </ol>
        `,
        icon: 'info',
        confirmButtonText: 'Compris!',
        background: getComputedStyle(document.documentElement).getPropertyValue('--card-bg'),
        color: getComputedStyle(document.documentElement).getPropertyValue('--text-color')
    });
}

// Update UI based on state
function updateUI() {
    updateParticipantsList();
    updateWinnersList();
    updateParticipantCount();
    updateSpinButton();
}

// Update participants list
function updateParticipantsList() {
    elements.participantsList.innerHTML = '';
    
    if (state.participants.length === 0) {
        elements.participantsList.innerHTML = `
            <div class="text-center p-3 text-muted">
                <i class="fas fa-users fa-2x mb-2"></i>
                <p>Aucun participant</p>
            </div>
        `;
        return;
    }
    
    state.participants.forEach(participant => {
        const li = document.createElement('div');
        li.className = 'list-group-item animate__animated animate__fadeIn';
        li.innerHTML = `
            <span>${participant.name}</span>
            <button class="btn btn-sm btn-outline-danger delete-btn" data-id="${participant.id}">
                <i class="fas fa-trash"></i>
            </button>
        `;
        elements.participantsList.appendChild(li);
        
        // Add event listener to delete button
        li.querySelector('.delete-btn').addEventListener('click', () => {
            if (state.animationsEnabled) {
                li.classList.add('animate__animated', 'animate__shakeX');
                setTimeout(() => {
                    removeParticipant(participant.id);
                }, 500);
            } else {
                removeParticipant(participant.id);
            }
        });
    });
}

// Update winners list
function updateWinnersList() {
    elements.winnersList.innerHTML = '';
    
    if (state.winners.length === 0) {
        elements.winnersList.innerHTML = `
            <div class="text-center p-3 text-muted">
                <i class="fas fa-trophy fa-2x mb-2"></i>
                <p>Aucun gagnant encore</p>
            </div>
        `;
        return;
    }
    
    state.winners.slice(0, 5).forEach(winner => {
        const li = document.createElement('div');
        li.className = 'list-group-item animate__animated animate__bounceIn';
        li.innerHTML = `
            <div>
                <strong class="text-success">${winner.name}</strong>
                <div class="small text-muted">${new Date(winner.winDate).toLocaleDateString()}</div>
            </div>
            <span class="badge bg-success rounded-pill">Gagnant</span>
        `;
        elements.winnersList.appendChild(li);
    });
}

// Update participant count
function updateParticipantCount() {
    elements.participantCount.textContent = state.participants.length;
}

// Update spin button state
function updateSpinButton() {
    elements.spinButton.disabled = state.participants.length < 2 || state.isSpinning;
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    notification.style.cssText = `
        top: 20px;
        right: 20px;
        z-index: 9999;
        min-width: 300px;
    `;
    notification.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    // Add to document
    document.body.appendChild(notification);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 3000);
}

// Save to localStorage
function saveToLocalStorage() {
    const data = {
        participants: state.participants,
        winners: state.winners,
        currentTheme: state.currentTheme,
        soundsEnabled: state.soundsEnabled,
        animationsEnabled: state.animationsEnabled,
        rotationSpeed: state.rotationSpeed
    };
    
    localStorage.setItem('luckySpinData', JSON.stringify(data));
}

// Load from localStorage
function loadFromLocalStorage() {
    const data = JSON.parse(localStorage.getItem('luckySpinData'));
    
    if (data) {
        state.participants = data.participants || [];
        state.winners = data.winners || [];
        state.currentTheme = data.currentTheme || 'light';
        state.soundsEnabled = data.soundsEnabled !== undefined ? data.soundsEnabled : true;
        state.animationsEnabled = data.animationsEnabled !== undefined ? data.animationsEnabled : true;
        state.rotationSpeed = data.rotationSpeed || 5;
        
        // Apply theme
        document.body.setAttribute('data-theme', state.currentTheme);
        
        // Update theme toggle icon
        const icon = elements.themeToggle.querySelector('i');
        if (state.currentTheme === 'dark' || state.currentTheme === 'casino') {
            icon.className = 'fas fa-sun';
        } else {
            icon.className = 'fas fa-moon';
        }
        
        // Update settings toggles
        elements.soundToggle.checked = state.soundsEnabled;
        elements.animationsToggle.checked = state.animationsEnabled;
        elements.rotationSpeed.value = state.rotationSpeed;
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', init);