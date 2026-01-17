// Roguelike Tycoon 3D Game Engine
class RoguelikeTycoon {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.grid = [];
        this.buildings = [];
        this.selectedBuildType = null;
        this.previewBuilding = null;

        // Game state
        this.state = {
            day: 1,
            gold: 150,
            energy: 80,
            materials: 30,
            research: 0,
            population: 5,
            basePopulation: 5,
            freeWorkers: 3,
            storage: 0,
            maxStorage: 10,
            health: 100,
            goldPerDay: 0,
            energyPerDay: 0,
            materialsPerDay: 0,
            researchPerDay: 0,
            defense: 0,
            peakGold: 100,
            buildingsBuilt: 0,
            score: 0,
            combo: 1,
            comboTimer: 0,
            blessedDays: 0,
            season: 0, // 0=Spring, 1=Summer, 2=Fall, 3=Winter
            // Usage tracking (current values per day)
            goldUsed: 0,
            energyUsed: 0,
            materialsUsed: 0,
            workersUsed: 0
        };

        // Ensure starting storage can hold initial resources (avoid discarding on day 1)
        this.state.maxStorage = Math.max(this.state.maxStorage, this.state.energy + this.state.materials);
        this.state.storage = Math.min(this.state.energy + this.state.materials, this.state.maxStorage);
        this.state.baseStorage = this.state.maxStorage; // Track baseline storage for recalcs

        // Strategic gameplay features (no luck!)
        this.floatingTexts = [];
        this.selectedBuilding = null;
        this.quests = [];
        this.currentQuest = null;
        this.market = {
            energyPrice: 2,
            materialsPrice: 3
        };
        this.unlockedTech = [];
        this.workers = {
            miners: 1,
            farmers: 0,
            researchers: 0,
            builders: 1
        };
        this.wave = {
            current: 1,
            daysUntil: 15,
            strength: 30,
            warned: false
        };
        this.technologies = [];
        this.dailyGoal = null;

        // Power cooldowns
        this.powers = {
            heal: { cost: 40, cooldown: 0, maxCooldown: 4 },
            rush: { cost: 20, cooldown: 0, maxCooldown: 2 },
            bless: { cost: 60, cooldown: 0, maxCooldown: 5 }
        };

        // Particles and effects
        this.particles = [];
        this.audioEnabled = true;
        this.audioContext = null;
        this.weather = { type: 'clear', particles: [] };
        this.cameraShake = { active: false, intensity: 0, duration: 0 };
        this.randomEvents = [];
        this.nextEventDay = 5;
        this.buildingAnimations = []; // Smoke and effect particles from buildings
        this.marketTrends = { energy: 0, materials: 0 }; // Price trends: -1 down, 0 stable, 1 up
        this.lastMarketPrices = { energy: 3, materials: 5 };
        this.milestones = { gold: 0, population: 0, buildings: 0 }; // Track milestones for celebrations
        this.comboBurstTimer = 0; // Timer for combo burst animations
        this.towerRangeIndicators = []; // Visual range indicators for towers
        this.skillEffects = []; // Active skill visual effects
        this.ambientParticles = []; // Ambient floating particles
        this.loggedResources = { gold: this.state.gold, energy: this.state.energy, materials: this.state.materials }; // Track last logged values for change logging
        this.spendContext = { gold: null, energy: null, materials: null, research: null }; // Track latest spend reason per resource

        // Time & auto progression
        this.dayLengthMs = 60000; // 60 seconds per day by default
        this.dayTimerId = null;
        this.timeSpeed = 1; // 1x, 2x, 4x
        this.isPaused = false;
        this.isGameOver = false;
        this.dayStartTime = Date.now();
        this.timeRemaining = this.dayLengthMs;
        this.currentHour = 6; // Start at 6 AM
        this.currentMinute = 0;
        this.gameLog = []; // Game log for bottom bar
        this.maxLogEntries = 8;

        // Achievements
        this.achievements = [
            { id: 'first_build', name: 'First Steps', desc: 'Build your first structure', unlocked: false },
            { id: 'builder', name: 'Master Builder', desc: 'Build 10 structures', unlocked: false },
            { id: 'survivor', name: 'Survivor', desc: 'Survive 10 days', unlocked: false },
            { id: 'rich', name: 'Wealthy', desc: 'Accumulate 500 gold', unlocked: false },
            { id: 'populous', name: 'Metropolis', desc: 'Reach 20 population', unlocked: false },
            { id: 'fortress', name: 'Fortress', desc: 'Build 5 towers', unlocked: false }
        ];

        // Building costs and properties
        this.buildingTypes = {
            house: { cost: 40, materialCost: 0, color: 0x8B4513, height: 1.5, population: 3, name: 'House', icon: '🏠' },
            mine: { cost: 60, materialCost: 5, color: 0x808080, height: 2, goldPerDay: 8, name: 'Mine', icon: '⛏️' },
            farm: { cost: 50, materialCost: 3, color: 0x90EE90, height: 1, energyPerDay: 5, name: 'Farm', icon: '🌾' },
            warehouse: { cost: 80, materialCost: 8, color: 0xFFD700, height: 2.5, storage: 30, name: 'Warehouse', icon: '📦' },
            tower: { cost: 100, materialCost: 10, color: 0x4169E1, height: 3, defense: 15, name: 'Tower', icon: '🗼' },
            factory: { cost: 150, materialCost: 20, color: 0xFF6347, height: 2, goldPerDay: 15, energyPerDay: -1, name: 'Factory', icon: '🏭' },
            temple: { cost: 100, materialCost: 12, color: 0xDDA0DD, height: 2.5, population: 4, defense: 8, name: 'Temple', icon: '⛪' },
            park: { cost: 70, materialCost: 2, color: 0x2ECC71, height: 1, goldPerDay: 2, name: 'Park', icon: '🏞️' }
        };

        // Roguelike elements
        this.events = [];
        this.eventTimer = 0;
        this.dangerLevel = 1;
        this.seed = Math.random();

        this.init();
        this.generateWorld();
        this.setupUI();
        this.initTechnologies();
        this.generateQuest();
        this.initWindowControls();
        this.initDraggableWindows();
        this.closeAllWindows();
        this.initDailyGoal();
        this.startDayTimer();
        this.animate();
    }

    init() {
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB);
        this.scene.fog = new THREE.Fog(0x87CEEB, 20, 50);

        // Camera
        this.camera = new THREE.PerspectiveCamera(
            60,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(10, 12, 10);
        this.camera.lookAt(0, 0, 0);

        // Renderer
        const canvas = document.getElementById('gameCanvas');
        this.renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;

        // Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 20, 10);
        directionalLight.castShadow = true;
        this.sunLight = directionalLight; // Store reference for day/night cycle
        directionalLight.shadow.camera.left = -20;
        directionalLight.shadow.camera.right = 20;
        directionalLight.shadow.camera.top = 20;
        directionalLight.shadow.camera.bottom = -20;
        this.scene.add(directionalLight);

        // Raycaster for mouse picking
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.hoveredBuilding = null;

        // Input handlers
        window.addEventListener('resize', () => this.onWindowResize());
        canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        canvas.addEventListener('click', (e) => this.onClick(e));
        canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.cancelBuild();
        });

        // Mouse wheel zoom
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const zoomSpeed = 0.5;
            const currentY = this.camera.position.y;
            const newY = currentY + (e.deltaY > 0 ? zoomSpeed : -zoomSpeed);
            this.camera.position.y = Math.max(5, Math.min(20, newY));
        }, { passive: false });

        // Keyboard controls
        this.keys = {};
        window.addEventListener('keydown', (e) => {
            const key = e.key.toLowerCase();
            if (this.isGameOver) return; // No input after defeat
            if (this.isPaused && key !== 'p') return; // Hotkeys locked while paused (except resume)

            this.keys[key] = true;
            if (e.key === ' ') {
                e.preventDefault();
                this.nextDay();
            }
            if (key === 'm') {
                this.toggleAudio();
            }
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });

        // Auto-pause when window loses focus
        window.addEventListener('blur', () => {
            if (!this.isPaused && !this.isGameOver) {
                this.wasPausedByBlur = false;
                this.togglePause();
                this.wasPausedByBlur = true;
            }
        });

        window.addEventListener('focus', () => {
            if (this.wasPausedByBlur && this.isPaused && !this.isGameOver) {
                this.togglePause();
                this.wasPausedByBlur = false;
            }
        });

        this.wasPausedByBlur = false;

        // Initialize audio
        this.initAudio();
    }

    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }

    toggleAudio() {
        this.audioEnabled = !this.audioEnabled;
        this.showNotification(this.audioEnabled ? '🔊 Music ON' : '🔇 Music OFF');
    }

    playSound(frequency = 440, duration = 0.1, type = 'sine', volume = 0.15) {
        if (!this.audioEnabled || !this.audioContext) return;

        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.frequency.value = frequency;
            oscillator.type = type;

            gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);

            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration);
        } catch (e) {
            // Silently fail if audio context has issues
        }
    }

    generateWorld() {
        // Generate procedural terrain
        const gridSize = 20;
        const tileSize = 1;

        // Create ground tiles with varying heights (procedural)
        for (let x = -gridSize / 2; x < gridSize / 2; x++) {
            for (let z = -gridSize / 2; z < gridSize / 2; z++) {
                const height = this.noise(x * 0.1 + this.seed, z * 0.1 + this.seed) * 0.3;
                const waterNoise = this.noise(x * 0.3, z * 0.3);
                const isWater = waterNoise < 0.2 && Math.abs(x) > 3 && Math.abs(z) > 3;

                const geometry = new THREE.BoxGeometry(tileSize - 0.05, 0.2, tileSize - 0.05);

                // Vary ground color based on position and water
                let color;
                if (isWater) {
                    color = 0x1E90FF; // Water
                } else {
                    const colorValue = this.noise(x * 0.2, z * 0.2);
                    color = colorValue > 0.5 ? 0x3CB371 : colorValue > 0.3 ? 0x228B22 : 0x8B7355; // Grass/dirt
                }

                const material = new THREE.MeshLambertMaterial({
                    color,
                    transparent: isWater,
                    opacity: isWater ? 0.7 : 1
                });

                const tile = new THREE.Mesh(geometry, material);
                tile.position.set(x * tileSize, isWater ? -0.2 : height - 0.1, z * tileSize);
                tile.receiveShadow = true;
                tile.userData = { x, z, occupied: isWater, height: isWater ? -0.2 : height, isWater };

                this.scene.add(tile);
                this.grid.push(tile);
            }
        }

        // Add some decorative rocks/trees (roguelike obstacles)
        for (let i = 0; i < 20; i++) {
            const x = Math.floor(Math.random() * gridSize - gridSize / 2);
            const z = Math.floor(Math.random() * gridSize - gridSize / 2);
            const tile = this.getTile(x, z);

            if (tile && !tile.userData.occupied && Math.abs(x) > 2 && Math.abs(z) > 2) {
                const isRock = Math.random() > 0.5;
                const size = 0.3 + Math.random() * 0.3;
                const geometry = isRock ?
                    new THREE.DodecahedronGeometry(size) :
                    new THREE.ConeGeometry(size * 0.5, size * 2, 8);
                const material = new THREE.MeshLambertMaterial({
                    color: isRock ? 0x808080 : 0x2F4F2F
                });
                const obj = new THREE.Mesh(geometry, material);
                obj.position.set(
                    x + Math.random() * 0.3 - 0.15,
                    tile.userData.height + size,
                    z + Math.random() * 0.3 - 0.15
                );
                obj.castShadow = true;
                this.scene.add(obj);
                tile.userData.occupied = true;
            }
        }
    }

    // Simple noise function for procedural generation
    noise(x, z) {
        const n = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
        return (n - Math.floor(n));
    }

    getTile(x, z) {
        return this.grid.find(tile =>
            tile.userData.x === x && tile.userData.z === z
        );
    }

    setupUI() {
        // Build menu buttons
        const buttons = document.querySelectorAll('.build-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                const type = btn.dataset.type;
                this.selectBuildType(type);
            });

            // Add tooltips
            btn.addEventListener('mouseenter', (e) => {
                const type = btn.dataset.type;
                const building = this.buildingTypes[type];
                if (!building) return;

                let tooltip = `<strong>${building.icon} ${building.name}</strong><br>`;
                tooltip += `Cost: ${building.cost} gold`;
                if (building.materialCost) tooltip += `, ${building.materialCost} materials`;
                tooltip += '<br>';
                if (building.goldPerDay) tooltip += `+${building.goldPerDay} gold/day<br>`;
                if (building.energyPerDay) tooltip += `${building.energyPerDay > 0 ? '+' : ''}${building.energyPerDay} energy/day<br>`;
                if (building.population) tooltip += `+${building.population} population<br>`;
                if (building.defense) tooltip += `+${building.defense} defense<br>`;
                if (building.storage) tooltip += `+${building.storage} storage<br>`;
                this.showTooltip(tooltip, e);
            });

            btn.addEventListener('mouseleave', () => {
                this.hideTooltip();
            });
        });

        // Restart button
        const restartBtn = document.getElementById('restartBtn');
        if (restartBtn) {
            restartBtn.addEventListener('click', () => {
                this.restart();
            });
        }

        // Power buttons (optional)
        const healPower = document.getElementById('healPower');
        const rushPower = document.getElementById('rushPower');
        const blessPower = document.getElementById('blessPower');
        if (healPower) healPower.addEventListener('click', () => this.usePower('heal'));
        if (rushPower) rushPower.addEventListener('click', () => this.usePower('rush'));
        if (blessPower) blessPower.addEventListener('click', () => this.usePower('bless'));

        // Log expand/collapse
        const logToggle = document.getElementById('logToggle');
        const bottomBar = document.getElementById('bottomBar');
        if (logToggle && bottomBar) {
            logToggle.addEventListener('click', () => {
                const expanded = bottomBar.classList.toggle('log-expanded');
                logToggle.textContent = expanded ? '↙ Collapse Log' : '↗ Expand Log';
            });
        }

        this.updateUI();
        this.updateAchievements();
    }

    // === Window controls & shortcuts ===
    initWindowControls() {
        const map = {
            btnMission: 'missionPanel',
            btnMarket: 'marketPanel',
            btnBuild: 'buildPanel',
            btnResearch: 'researchPanel',
            btnAchievements: 'achievementsPanel',
            btnQuest: 'questPanel',
            btnControls: 'controlsPanel',
            btnDaily: 'dailyPanel'
        };

        Object.keys(map).forEach(btnId => {
            const btn = document.getElementById(btnId);
            if (btn) btn.addEventListener('click', () => this.openWindow(map[btnId]));
        });

        // File operations
        const btnNew = document.getElementById('btnNewGame');
        const btnSave = document.getElementById('btnSaveGame');
        const btnLoad = document.getElementById('btnLoadGame');
        if (btnNew) btnNew.addEventListener('click', () => this.restart());
        if (btnSave) btnSave.addEventListener('click', () => this.saveGame());
        if (btnLoad) btnLoad.addEventListener('click', () => this.loadGame());

        // Time control buttons
        const pauseBtn = document.getElementById('btnPause');
        const speed1 = document.getElementById('btnSpeed1');
        const speed2 = document.getElementById('btnSpeed2');
        const speed4 = document.getElementById('btnSpeed4');
        const nextDayBtn = document.getElementById('btnNextDay');
        if (pauseBtn) pauseBtn.addEventListener('click', () => this.togglePause());
        if (speed1) speed1.addEventListener('click', () => this.setTimeSpeed(1));
        if (speed2) speed2.addEventListener('click', () => this.setTimeSpeed(2));
        if (speed4) speed4.addEventListener('click', () => this.setTimeSpeed(4));
        if (nextDayBtn) nextDayBtn.addEventListener('click', () => this.advanceDayManually());

        // Keyboard shortcuts (number keys to avoid conflict with camera WASDQE)
        window.addEventListener('keydown', (e) => {
            const key = e.key.toLowerCase();
            if (this.isGameOver) return;
            if (this.isPaused && key !== 'p') return;

            if (key === '1') this.openWindow('missionPanel');
            if (key === '2') this.openWindow('marketPanel');
            if (key === '3') this.openWindow('buildPanel');
            if (key === '4') this.openWindow('researchPanel');
            if (key === '5') this.openWindow('questPanel');
            if (key === '6') this.openWindow('achievementsPanel');
            if (key === '7') this.openWindow('controlsPanel');
            if (key === '8') this.openWindow('dailyPanel');

            if (key === 'p') this.togglePause();
            if (key === 'escape') this.closeAllWindows();
        });
    }

    togglePanel(id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.style.display = (el.style.display === 'none' || getComputedStyle(el).display === 'none') ? 'block' : 'none';
    }

    // Single-window mode helpers (modal windows only)
    closeAllWindows() {
        const ids = ['missionPanel', 'marketPanel', 'buildPanel', 'researchPanel', 'questPanel', 'achievementsPanel', 'controlsPanel', 'dailyPanel'];
        ids.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
    }

    openWindow(id) {
        const el = document.getElementById(id);
        if (!el) return;

        // If already open, close it
        if (el.style.display === 'block') {
            el.style.display = 'none';
            return;
        }

        // Close all other modal windows and open the requested one
        this.closeAllWindows();
        el.style.display = 'block';
        el.style.position = 'fixed';
        el.style.zIndex = '500';
    }

    closeWindow(id) {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    }

    // === Draggable windows (for modal windows only) ===
    initDraggableWindows() {
        this.makeDraggable('info', 'h2');
        this.makeDraggable('questPanel', 'h3');
        this.makeDraggable('achievements', 'h3');
        this.makeDraggable('controls', 'h3');
    }

    makeDraggable(panelId, handleSelector) {
        const panel = document.getElementById(panelId);
        if (!panel) return;
        const handle = panel.querySelector(handleSelector) || panel;
        let dragging = false;
        let offsetX = 0, offsetY = 0;

        handle.style.cursor = 'move';
        panel.style.position = 'absolute';

        const onMouseDown = (e) => {
            dragging = true;
            const rect = panel.getBoundingClientRect();
            offsetX = e.clientX - rect.left;
            offsetY = e.clientY - rect.top;
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        };

        const onMouseMove = (e) => {
            if (!dragging) return;
            const x = e.clientX - offsetX;
            const y = e.clientY - offsetY;
            panel.style.left = x + 'px';
            panel.style.top = y + 'px';
        };

        const onMouseUp = () => {
            dragging = false;
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };

        handle.addEventListener('mousedown', onMouseDown);
    }

    // === Auto day progression ===
    startDayTimer() {
        if (this.dayTimerId) clearInterval(this.dayTimerId);
        this.dayStartTime = Date.now();
        this.timeRemaining = this.dayLengthMs / this.timeSpeed; // full day remaining at start
        const intervalMs = Math.max(100, this.dayLengthMs / this.timeSpeed);
        this.dayTimerId = setInterval(() => {
            if (!this.isPaused) {
                const elapsed = Date.now() - this.dayStartTime;
                this.timeRemaining = Math.max(0, this.dayLengthMs / this.timeSpeed - elapsed);
                this.updateClockDisplay();
                if (this.timeRemaining <= 0) {
                    this.nextDay();
                    this.dayStartTime = Date.now();
                    this.timeRemaining = this.dayLengthMs / this.timeSpeed;
                }
            }
        }, 100);
    }

    updateClockDisplay() {
        const el = document.getElementById('dayTimer');
        if (el) {
            // Progress through 24 hours starting at 1 AM
            const totalDuration = this.dayLengthMs / this.timeSpeed;
            const elapsed = totalDuration - this.timeRemaining;
            const progress = Math.min(Math.max(elapsed / totalDuration, 0), 1);
            const totalMinutes = Math.floor(progress * 1440); // 24 * 60 minutes
            let hour = (1 + Math.floor(totalMinutes / 60)) % 24;
            let minute = totalMinutes % 60;

            const hourStr = hour.toString().padStart(2, '0');
            const minStr = minute.toString().padStart(2, '0');
            el.textContent = `${hourStr}:${minStr}`;
        }
    }

    advanceDayManually() {
        this.nextDay();
        this.dayStartTime = Date.now();
    }

    togglePause() {
        if (this.isGameOver) return;
        this.isPaused = !this.isPaused;
        if (!this.isPaused) {
            this.dayStartTime = Date.now() - (this.dayLengthMs / this.timeSpeed - this.timeRemaining);
        } else {
            this.keys = {}; // Clear movement/input while paused
        }
        this.showNotification(this.isPaused ? '⏸️ Paused' : '▶️ Resumed');

        // Update pause button appearance
        const pauseBtn = document.getElementById('btnPause');
        if (pauseBtn) {
            pauseBtn.textContent = this.isPaused ? '▶️' : '⏸️';
            pauseBtn.title = this.isPaused ? 'Resume' : 'Pause';
            if (this.isPaused) {
                pauseBtn.style.background = 'linear-gradient(135deg, rgba(255, 107, 107, 0.8) 0%, rgba(255, 90, 90, 0.8) 100%)';
            } else {
                pauseBtn.style.background = 'linear-gradient(135deg, rgba(42, 74, 122, 0.8) 0%, rgba(58, 90, 154, 0.8) 100%)';
            }
        }
    }

    setTimeSpeed(speed) {
        this.timeSpeed = speed;
        this.showNotification(`⏱️ Speed: ${speed}x`);
        this.startDayTimer();

        // Update button states
        ['btnSpeed1', 'btnSpeed2', 'btnSpeed4'].forEach(id => {
            const btn = document.getElementById(id);
            if (btn) {
                btn.style.opacity = '0.6';
                btn.style.border = '2px solid rgba(74, 158, 255, 0.5)';
                btn.style.boxShadow = 'none';
            }
        });

        const activeBtn = document.getElementById(`btnSpeed${speed}`);
        if (activeBtn) {
            activeBtn.style.opacity = '1';
            activeBtn.style.border = '2px solid #4a9eff';
            activeBtn.style.boxShadow = '0 0 15px rgba(74, 158, 255, 0.6)';
        }
    }

    showTooltip(content, event) {
        const tooltip = document.getElementById('tooltip');
        tooltip.innerHTML = content;
        tooltip.style.display = 'block';
        tooltip.style.left = event.clientX + 15 + 'px';
        tooltip.style.top = event.clientY + 15 + 'px';
    }

    hideTooltip() {
        document.getElementById('tooltip').style.display = 'none';
    }

    selectBuildType(type) {
        // Deselect all buttons
        document.querySelectorAll('.build-btn').forEach(btn => {
            btn.classList.remove('selected');
        });

        if (this.selectedBuildType === type) {
            this.selectedBuildType = null;
            if (this.previewBuilding) {
                this.scene.remove(this.previewBuilding);
                this.previewBuilding = null;
            }
        } else {
            this.selectedBuildType = type;
            // Highlight selected button
            const btn = document.querySelector(`[data-type="${type}"]`);
            if (btn) btn.classList.add('selected');
            this.createPreview(type);
            // Hide build panel while building
            this.closeWindow('buildPanel');
        }
    }

    createPreview(type) {
        if (this.previewBuilding) {
            this.scene.remove(this.previewBuilding);
        }

        const buildType = this.buildingTypes[type];
        if (!buildType) return;

        const geometry = new THREE.BoxGeometry(0.8, buildType.height, 0.8);
        const material = new THREE.MeshLambertMaterial({
            color: buildType.color,
            transparent: true,
            opacity: 0.6
        });
        this.previewBuilding = new THREE.Mesh(geometry, material);
        this.scene.add(this.previewBuilding);
    }

    onMouseMove(event) {
        const rect = event.target.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        // Building hover effect
        if (!this.selectedBuildType) {
            this.raycaster.setFromCamera(this.mouse, this.camera);
            const buildingHits = this.raycaster.intersectObjects(this.buildings);

            // Reset previous hover
            if (this.hoveredBuilding && !buildingHits.find(h => h.object === this.hoveredBuilding)) {
                if (this.hoveredBuilding.material.emissive) {
                    this.hoveredBuilding.material.emissive.setHex(0x000000);
                    this.hoveredBuilding.material.emissiveIntensity = 0;
                }
                this.hoveredBuilding = null;
            }

            // Apply new hover
            if (buildingHits.length > 0) {
                const building = buildingHits[0].object;
                if (building !== this.hoveredBuilding) {
                    if (this.hoveredBuilding && this.hoveredBuilding.material.emissive) {
                        this.hoveredBuilding.material.emissive.setHex(0x000000);
                        this.hoveredBuilding.material.emissiveIntensity = 0;
                    }
                    this.hoveredBuilding = building;
                    if (building.material.emissive) {
                        building.material.emissive.setHex(0x555555);
                        building.material.emissiveIntensity = 0.6;
                    }
                }
            }
        }

        if (this.previewBuilding) {
            this.raycaster.setFromCamera(this.mouse, this.camera);
            const intersects = this.raycaster.intersectObjects(this.grid);

            if (intersects.length > 0) {
                const tile = intersects[0].object;
                const buildType = this.buildingTypes[this.selectedBuildType];
                this.previewBuilding.position.set(
                    tile.position.x,
                    tile.userData.height + buildType.height / 2,
                    tile.position.z
                );

                // Change color if can't build
                if (tile.userData.occupied || this.state.gold < buildType.cost) {
                    this.previewBuilding.material.color.setHex(0xff0000);
                } else {
                    this.previewBuilding.material.color.setHex(buildType.color);
                }
            }
        }
    }

    onClick(event) {
        // Check if clicking on canvas (not UI)
        if (event.target.tagName === 'CANVAS') {
            // Close all windows when clicking on map (except when building)
            if (!this.selectedBuildType) {
                this.closeAllWindows();
            }
        }

        // Check if clicking on a building first (for upgrades)
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const buildingIntersects = this.raycaster.intersectObjects(this.buildings);

        if (buildingIntersects.length > 0 && !this.selectedBuildType) {
            const building = buildingIntersects[0].object;
            if (event.shiftKey) {
                this.removeBuilding(building);
            } else {
                this.showBuildingInfo(building);
            }
            return;
        }

        if (!this.selectedBuildType) return;

        const intersects = this.raycaster.intersectObjects(this.grid);

        if (intersects.length > 0) {
            const tile = intersects[0].object;
            this.placeBuilding(this.selectedBuildType, tile);
        }
    }

    placeBuilding(type, tile) {
        const buildType = this.buildingTypes[type];

        if (tile.userData.occupied) {
            this.playSound(220, 0.12, 'sine', 0.08);
            return;
        }

        // Check material cost (with tech bonus)
        let materialCost = buildType.materialCost || 0;
        if (type === 'factory' && this.unlockedTech.includes('mass_production')) {
            materialCost = Math.max(0, materialCost - 30);
        }

        if (this.state.gold < buildType.cost) {
            this.showNotification(`Need ${buildType.cost} gold!`);
            this.playSound(200, 0.12, 'triangle', 0.08);
            return;
        }

        if (this.state.materials < materialCost) {
            this.showNotification(`Need ${materialCost} materials!`);
            this.playSound(200, 0.12, 'triangle', 0.08);
            return;
        }

        if (!this.spendContext) this.spendContext = { gold: null, energy: null, materials: null, research: null };
        this.spendContext.gold = `build ${buildType.name}`;
        this.spendContext.materials = materialCost > 0 ? `build ${buildType.name}` : null;

        // Deduct cost
        this.state.gold -= buildType.cost;
        this.state.materials -= materialCost;
        this.state.buildingsBuilt++;

        // Play build sound with variation
        const buildSounds = [523, 587, 659, 698];
        this.playSound(buildSounds[Math.floor(Math.random() * buildSounds.length)], 0.15, 'triangle', 0.12);

        // Create building
        const geometry = new THREE.BoxGeometry(0.8, buildType.height, 0.8);
        const material = new THREE.MeshLambertMaterial({ color: buildType.color });
        const building = new THREE.Mesh(geometry, material);
        building.position.set(
            tile.position.x,
            tile.userData.height + buildType.height / 2,
            tile.position.z
        );
        building.castShadow = true;
        building.receiveShadow = true;
        building.userData = { type, tile, level: 1 };

        // Animate building appearing
        building.scale.set(0.1, 0.1, 0.1);
        this.animateBuilding(building);

        this.scene.add(building);
        this.buildings.push(building);

        // Add floating icon to show what building produces
        this.addBuildingIcon(building, type);
        tile.userData.occupied = true;

        // Create particle effect
        this.createParticles(tile.position.x, tile.userData.height + buildType.height / 2, tile.position.z, buildType.color);

        // Apply tech effects
        this.applyTechEffects();

        // Check for adjacency bonuses (synergies!)
        const bonus = this.checkAdjacencyBonus(building);
        if (bonus > 0) {
            this.state.score += bonus * 10;
            this.state.combo++;
            this.state.comboTimer = 5; // Combo lasts 5 days
            this.showFloatingText(`+${bonus * 10} SYNERGY BONUS!`, tile.position.x, tile.userData.height + 2, tile.position.z, '#FFD700');
            this.playSound(659, 0.2, 'sine', 0.15);
        }

        // Update score with combo multiplier
        this.state.score += Math.floor(buildType.cost * this.state.combo);

        // Show floating text
        this.showFloatingText(`+${Math.floor(buildType.cost * this.state.combo)}`, tile.position.x, tile.userData.height + 1.5, tile.position.z, '#4a9eff');

        // Log building
        this.addLog(`Built ${buildType.icon} ${buildType.name}`, 'build');

        // Update quest progress
        this.updateQuestProgress('build', type);
        this.updateDailyGoalProgress('build', type);

        this.checkAchievements();
        this.updateUI();
        this.cancelBuild();
    }

    removeBuilding(building) {
        const type = building.userData.type;
        const buildType = this.buildingTypes[type];
        const tile = building.userData.tile;

        // Refund half cost
        const materialCost = buildType.materialCost || 0;
        const refundGold = Math.floor(buildType.cost * 0.5);
        const refundMat = Math.floor(materialCost * 0.5);
        this.state.gold += refundGold;
        this.state.materials += refundMat;

        // Free tile
        if (tile) tile.userData.occupied = false;

        // Remove icon if attached
        if (building.userData.icon) {
            this.scene.remove(building.userData.icon);
        }

        // Debris burst
        this.createParticles(building.position.x, building.position.y, building.position.z, 0xaaaaaa, 18);

        this.scene.remove(building);
        this.buildings = this.buildings.filter(b => b !== building);

        this.addLog(`Removed ${buildType ? buildType.name : 'building'} (+${refundGold}g, +${refundMat} mat)`, 'warning');
        this.showNotification('🏚️ Building removed');
        this.updateUI();
    }

    removeBuildingById(buildingId) {
        const building = this.buildings.find(b => b.uuid === buildingId);
        if (!building) return;
        this.removeBuilding(building);
        const popup = document.getElementById('buildingPopup');
        if (popup) popup.remove();
    }

    animateBuilding(building) {
        const animate = () => {
            if (building.scale.x < 1) {
                building.scale.x += 0.05;
                building.scale.y += 0.05;
                building.scale.z += 0.05;
                requestAnimationFrame(animate);
            } else {
                building.scale.set(1, 1, 1);
            }
        };
        animate();
    }

    addBuildingIcon(building, type) {
        const buildType = this.buildingTypes[type];
        if (!buildType.icon) return;

        // Create canvas for text
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        ctx.font = '40px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(buildType.icon, 32, 32);

        const texture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.position.set(
            building.position.x,
            building.position.y + buildType.height + 0.8,
            building.position.z
        );
        sprite.scale.set(0.6, 0.6, 0.6);
        sprite.userData.isIcon = true;
        sprite.userData.building = building;
        this.scene.add(sprite);
        building.userData.icon = sprite;
    }

    createParticles(x, y, z, color, count = 20) {
        const maxParticles = 400;
        // Trim oldest particles if above cap
        while (this.particles.length > maxParticles) {
            const old = this.particles.shift();
            if (old) this.scene.remove(old);
        }

        for (let i = 0; i < count; i++) {
            const size = 0.03 + Math.random() * 0.04;
            const geometry = new THREE.SphereGeometry(size);
            const material = new THREE.MeshBasicMaterial({
                color,
                transparent: true,
                opacity: 0.8 + Math.random() * 0.2
            });
            const particle = new THREE.Mesh(geometry, material);

            particle.position.set(x, y, z);
            particle.velocity = {
                x: (Math.random() - 0.5) * 0.25,
                y: Math.random() * 0.35 + 0.1,
                z: (Math.random() - 0.5) * 0.25
            };
            particle.life = 1;
            particle.rotation.x = Math.random() * Math.PI;
            particle.rotation.y = Math.random() * Math.PI;

            this.scene.add(particle);
            this.particles.push(particle);
        }
    }

    cancelBuild() {
        this.selectedBuildType = null;
        if (this.previewBuilding) {
            this.scene.remove(this.previewBuilding);
            this.previewBuilding = null;
        }
        document.querySelectorAll('.build-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
    }

    checkAchievements() {
        const checks = [
            { id: 'first_build', condition: () => this.state.buildingsBuilt >= 1 },
            { id: 'builder', condition: () => this.state.buildingsBuilt >= 10 },
            { id: 'survivor', condition: () => this.state.day >= 10 },
            { id: 'rich', condition: () => this.state.gold >= 500 },
            { id: 'populous', condition: () => this.state.population >= 20 },
            { id: 'fortress', condition: () => this.buildings.filter(b => b.userData.type === 'tower').length >= 5 }
        ];

        checks.forEach(check => {
            const achievement = this.achievements.find(a => a.id === check.id);
            if (achievement && !achievement.unlocked && check.condition()) {
                achievement.unlocked = true;
                this.showNotification(`🏆 Achievement: ${achievement.name}!`);
                // Epic achievement celebration
                this.shakeCamera(0.3, 0.6);
                this.playSound(1200, 0.3, 'square');
                setTimeout(() => this.playSound(1400, 0.3, 'sine'), 100);
                setTimeout(() => this.playSound(1600, 0.3, 'triangle'), 200);
                this.createAchievementBurst();
                this.showFloatingText('ACHIEVEMENT!', 0, 5, 0, '#FFD700');
                this.updateAchievements();
            }
        });
    }

    updateAchievements() {
        const list = document.getElementById('achievementList');
        list.innerHTML = this.achievements.map(a =>
            `<div class="achievement ${a.unlocked ? 'unlocked' : ''}">
                ${a.unlocked ? '✅' : '⬜'} <strong>${a.name}</strong><br>
                <small>${a.desc}</small>
            </div>`
        ).join('');
    }

    // === NEW FUN GAMEPLAY FEATURES ===

    showFloatingText(text, x, y, z, color = '#fff') {
        const maxFloatingTexts = 25;
        if (this.floatingTexts.length >= maxFloatingTexts) {
            // Drop the oldest to keep UI light
            this.floatingTexts.shift();
            const oldEl = document.getElementById('ft-0');
            if (oldEl) oldEl.remove();
        }

        const floatingText = {
            text,
            x, y, z,
            color,
            life: 1.5,
            velocity: 0.02
        };
        this.floatingTexts.push(floatingText);
    }

    updateFloatingTexts() {
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.life -= 0.016;
            ft.y += ft.velocity;

            if (ft.life <= 0) {
                this.floatingTexts.splice(i, 1);
                continue;
            }

            // Project 3D position to screen
            const vector = new THREE.Vector3(ft.x, ft.y, ft.z);
            vector.project(this.camera);

            const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
            const y = (-vector.y * 0.5 + 0.5) * window.innerHeight;

            // Create or update DOM element
            let element = document.getElementById(`ft-${i}`);
            if (!element) {
                element = document.createElement('div');
                element.id = `ft-${i}`;
                element.className = 'floating-text';
                element.style.color = ft.color;
                element.textContent = ft.text;
                document.getElementById('ui').appendChild(element);
            }

            element.style.left = x + 'px';
            element.style.top = y + 'px';
            element.style.opacity = ft.life / 1.5;

            if (ft.life <= 0) {
                element.remove();
            }
        }
    }

    checkAdjacencyBonus(building) {
        const tile = building.userData.tile;
        const type = building.userData.type;
        let bonusCount = 0;

        // Check adjacent tiles (synergy system)
        const adjacent = [
            this.getTile(tile.userData.x + 1, tile.userData.z),
            this.getTile(tile.userData.x - 1, tile.userData.z),
            this.getTile(tile.userData.x, tile.userData.z + 1),
            this.getTile(tile.userData.x, tile.userData.z - 1)
        ];

        adjacent.forEach(adjTile => {
            if (!adjTile) return;
            const adjBuilding = this.buildings.find(b => b.userData.tile === adjTile);
            if (!adjBuilding) return;

            // Synergy rules
            if (type === 'house' && adjBuilding.userData.type === 'farm') bonusCount++;
            if (type === 'mine' && adjBuilding.userData.type === 'warehouse') bonusCount++;
            if (type === 'factory' && adjBuilding.userData.type === 'mine') bonusCount++;
            if (type === 'tower' && adjBuilding.userData.type === 'tower') bonusCount++;
            if (type === 'temple' && adjBuilding.userData.type === 'house') bonusCount++;
            if (type === 'park' && (adjBuilding.userData.type === 'house' || adjBuilding.userData.type === 'temple')) bonusCount++;
        });

        return bonusCount;
    }

    showBuildingInfo(building) {
        const type = building.userData.type;
        const level = building.userData.level || 1;
        const buildType = this.buildingTypes[type];
        const upgradeCost = buildType.cost * level;

        // Create a popup showing building info and upgrade option
        const refundGold = Math.floor(buildType.cost * 0.5);
        const refundMat = Math.floor((buildType.materialCost || 0) * 0.5);

        const popup = `
            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); 
                 background: rgba(0,0,0,0.95); padding: 30px; border-radius: 15px; 
                 border: 3px solid ${building.material.color.getStyle()}; z-index: 10000; min-width: 300px;">
                <h2 style="color: ${building.material.color.getStyle()}; margin: 0 0 15px 0;">
                    ${buildType.icon} ${buildType.name} (Level ${level})
                </h2>
                <div style="margin: 10px 0; font-size: 14px;">
                    ${buildType.goldPerDay ? `💰 Gold: +${buildType.goldPerDay * level}/day<br>` : ''}
                    ${buildType.energyPerDay ? `⚡ Energy: ${buildType.energyPerDay > 0 ? '+' : ''}${buildType.energyPerDay * level}/day<br>` : ''}
                    ${buildType.population ? `👥 Population: +${buildType.population * level}<br>` : ''}
                    ${buildType.defense ? `🛡️ Defense: +${buildType.defense * level}<br>` : ''}
                </div>
                <button onclick="game.upgradeBuilding('${building.uuid}')" 
                    style="padding: 10px 20px; background: #4a9eff; border: none; color: #fff; 
                           cursor: pointer; border-radius: 5px; font-size: 14px; margin: 10px 5px;"
                    ${this.state.gold < upgradeCost ? 'disabled' : ''}>
                    ⬆️ Upgrade (${upgradeCost}g)
                </button>
                <button onclick="game.removeBuildingById('${building.uuid}')" 
                    style="padding: 10px 20px; background: #ff6b6b; border: none; color: #fff; 
                           cursor: pointer; border-radius: 5px; font-size: 14px; margin: 10px 5px;">
                    🗑️ Demolish (+${refundGold}g, +${refundMat} mat)
                </button>
                <button onclick="document.getElementById('buildingPopup').remove()" 
                    style="padding: 10px 20px; background: #ff6b6b; border: none; color: #fff; 
                           cursor: pointer; border-radius: 5px; font-size: 14px; margin: 10px 5px;">
                    Close
                </button>
            </div>
        `;

        let popupEl = document.getElementById('buildingPopup');
        if (popupEl) popupEl.remove();

        const div = document.createElement('div');
        div.id = 'buildingPopup';
        div.innerHTML = popup;
        div.style.position = 'absolute';
        div.style.top = '0';
        div.style.left = '0';
        div.style.width = '100%';
        div.style.height = '100%';
        div.style.pointerEvents = 'auto';
        document.getElementById('ui').appendChild(div);

        this.playSound(600, 0.1, 'sine');
    }

    upgradeBuilding(buildingId) {
        const building = this.buildings.find(b => b.uuid === buildingId);
        if (!building) return;

        const buildType = this.buildingTypes[building.userData.type];
        const level = building.userData.level || 1;
        const cost = buildType.cost * level;

        if (this.state.gold < cost) {
            this.playSound(200, 0.1, 'square');
            return;
        }

        if (!this.spendContext) this.spendContext = { gold: null, energy: null, materials: null, research: null };
        this.spendContext.gold = `upgrade ${buildType.name}`;

        this.state.gold -= cost;
        building.userData.level = level + 1;

        // Enhanced visual upgrade - taller, glowing pulse, and icon update
        building.scale.y = 1 + (level * 0.2);
        if (building.material.emissive) {
            building.material.emissive.setHex(0x666666);
            setTimeout(() => {
                if (building.material && building.material.emissive) {
                    building.material.emissive.setHex(0x000000);
                }
            }, 800);
        }

        // Update icon position
        if (building.userData.icon) {
            building.userData.icon.position.y = building.position.y + buildType.height * building.scale.y + 0.8;
        }

        // Update stats
        if (buildType.goldPerDay) this.state.goldPerDay += buildType.goldPerDay;
        if (buildType.energyPerDay) this.state.energyPerDay += buildType.energyPerDay;
        if (buildType.population) this.state.population += buildType.population;
        if (buildType.defense) this.state.defense += buildType.defense;

        this.createParticles(building.position.x, building.position.y, building.position.z, 0xFFD700);
        this.showFloatingText(`UPGRADED!`, building.position.x, building.position.y + 2, building.position.z, '#FFD700');
        this.playSound(900, 0.3, 'square');

        document.getElementById('buildingPopup').remove();
        this.updateUI();
    }

    usePower(powerType) {
        const power = this.powers[powerType];

        if (power.cooldown > 0) {
            this.showNotification(`⏱️ Cooldown: ${power.cooldown} days left`);
            return;
        }

        if (this.state.gold < power.cost) {
            this.playSound(200, 0.1, 'square');
            return;
        }

        if (!this.spendContext) this.spendContext = { gold: null, energy: null, materials: null, research: null };
        this.spendContext.gold = `use ${powerType} power`;

        this.state.gold -= power.cost;
        power.cooldown = power.maxCooldown;

        switch (powerType) {
            case 'heal':
                this.state.health = Math.min(100, this.state.health + 30);
                this.showNotification(`💚 Healed +30 HP!`);
                this.showFloatingText('+30 HP', 0, 3, 0, '#00ff00');
                this.playSound(440, 0.25, 'sine', 0.12);
                this.createSkillEffect('heal');
                break;
            case 'rush':
                this.state.gold += 50;
                this.showNotification(`⚡ Gold Rush! +50 gold!`);
                this.showFloatingText('+50 GOLD', 0, 3, 0, '#FFD700');
                this.playSound(523, 0.25, 'sine', 0.12);
                this.createSkillEffect('rush');
                break;
            case 'bless':
                this.state.blessedDays = 3;
                this.showNotification(`✨ Blessed! 2x income for 3 days!`);
                this.showFloatingText('BLESSED!', 0, 3, 0, '#ff00ff');
                this.playSound(587, 0.3, 'sine', 0.12);
                this.createSkillEffect('bless');
                break;
        }

        this.updateUI();
    }

    generateQuest() {
        const questTypes = [
            { type: 'build', target: 5, reward: 100, text: 'Build 5 buildings', icon: '🏗️' },
            { type: 'gold', target: 300, reward: 50, text: 'Accumulate 300 gold', icon: '💰' },
            { type: 'population', target: 10, reward: 80, text: 'Reach 10 population', icon: '👥' },
            { type: 'survive', target: 7, reward: 120, text: 'Survive 7 days', icon: '📅' },
            { type: 'buildType', target: 'tower', count: 3, reward: 150, text: 'Build 3 towers', icon: '🗼' }
        ];

        this.currentQuest = questTypes[Math.floor(Math.random() * questTypes.length)];
        this.currentQuest.progress = 0;
        this.currentQuest.completed = false;
        this.updateQuestUI();
    }

    updateQuestProgress(action, value) {
        if (!this.currentQuest || this.currentQuest.completed) return;

        switch (this.currentQuest.type) {
            case 'build':
                if (action === 'build') this.currentQuest.progress++;
                break;
            case 'gold':
                this.currentQuest.progress = this.state.gold;
                break;
            case 'population':
                this.currentQuest.progress = this.state.population;
                break;
            case 'survive':
                if (action === 'day') this.currentQuest.progress++;
                break;
            case 'buildType':
                if (action === 'build' && value === this.currentQuest.target) {
                    this.currentQuest.progress++;
                }
                break;
        }

        this.updateQuestUI();

        if (this.currentQuest.progress >= this.currentQuest.target ||
            (this.currentQuest.type === 'buildType' && this.currentQuest.progress >= this.currentQuest.count)) {
            this.completeQuest();
        }
    }

    completeQuest() {
        if (!this.currentQuest || this.currentQuest.completed) return;
        this.currentQuest.completed = true;
        this.state.gold += this.currentQuest.reward;
        this.state.score += this.currentQuest.reward * 2;
        this.showNotification(`✅ Quest Complete! +${this.currentQuest.reward} gold!`);
        this.showFloatingText(`+${this.currentQuest.reward}g QUEST!`, 0, 4, 0, '#FFD700');
        this.playSound(1500, 0.5, 'square');
        this.createParticles(0, 3, 0, 0xFFD700);

        setTimeout(() => this.generateQuest(), 2000);
    }

    updateQuestUI() {
        if (!this.currentQuest) return;

        const progress = this.currentQuest.type === 'buildType' ?
            this.currentQuest.progress / this.currentQuest.count :
            this.currentQuest.progress / this.currentQuest.target;

        document.getElementById('questText').textContent =
            `${this.currentQuest.icon} ${this.currentQuest.text} (${Math.min(100, Math.floor(progress * 100))}%)`;
        document.getElementById('questBar').style.width = Math.min(100, progress * 100) + '%';
    }

    // === STRATEGIC DEPTH FEATURES (NO LUCK!) ===

    initTechnologies() {
        this.technologies = [
            { id: 'efficient_mining', name: 'Efficient Mining', cost: 50, effect: 'Mines produce +2 gold', unlocked: false },
            { id: 'farming_tech', name: 'Advanced Farming', cost: 60, effect: 'Farms produce +2 energy', unlocked: false },
            { id: 'fortification', name: 'Fortification', cost: 80, effect: 'Towers get +5 defense', unlocked: false },
            { id: 'mass_production', name: 'Mass Production', cost: 100, effect: 'Factories cost -30 materials to build', unlocked: false },
            { id: 'population_growth', name: 'Population Growth', cost: 70, effect: 'Houses produce +1 population', unlocked: false },
            { id: 'trade_routes', name: 'Trade Routes', cost: 90, effect: 'Market prices 50% better', unlocked: false }
        ];
        this.updateResearchUI();
    }

    updateResearchUI() {
        const list = document.getElementById('researchList');
        list.innerHTML = this.technologies.map(tech =>
            `<div style="margin: 8px 0; padding: 8px; background: ${tech.unlocked ? 'rgba(76, 175, 80, 0.3)' : 'rgba(0,0,0,0.3)'}; border-radius: 5px; border: 1px solid ${tech.unlocked ? '#4CAF50' : '#666'};">
                <div style="margin-bottom: 4px;">
                    <strong>${tech.unlocked ? '✓' : '○'} ${tech.name}</strong>
                    ${!tech.unlocked ? `<button onclick="game.researchTech('${tech.id}')" 
                        style="float: right; padding: 3px 8px; background: #9370DB; border: none; color: #fff; cursor: pointer; border-radius: 3px; font-size: 10px;"
                        ${this.state.research < tech.cost ? 'disabled' : ''}>
                        ${tech.cost}📚
                    </button>` : ''}
                </div>
                <small style="color: #aaa;">${tech.effect}</small>
            </div>`
        ).join('');
    }

    researchTech(techId) {
        const tech = this.technologies.find(t => t.id === techId);
        if (!tech || tech.unlocked) return;

        if (this.state.research < tech.cost) {
            this.playSound(200, 0.1, 'square');
            return;
        }

        if (!this.spendContext) this.spendContext = { gold: null, energy: null, materials: null, research: null };
        this.spendContext.research = `research ${tech.name}`;

        this.state.research -= tech.cost;
        tech.unlocked = true;
        this.unlockedTech.push(techId);

        this.showNotification(`🔬 Researched: ${tech.name}!`);
        this.showFloatingText(`${tech.name}!`, 0, 4, 0, '#9370DB');
        this.playSound(1100, 0.4, 'sine');
        this.createParticles(0, 3, 0, 0x9370DB);

        // Apply immediate effects
        this.applyTechEffects();
        this.updateResearchUI();
        this.updateUI();
    }

    applyTechEffects() {
        // Recalculate all building effects with tech bonuses
        this.state.goldPerDay = 0;
        this.state.energyPerDay = 0;
        this.state.materialsPerDay = 0;
        this.state.defense = 0;
        this.state.population = this.state.basePopulation || 5;
        this.state.maxStorage = this.state.baseStorage || 10; // Base capacity (respect starting storage)
        this.state.researchPerDay = 0; // Currently no non-worker research sources

        this.buildings.forEach(building => {
            const type = building.userData.type;
            const level = building.userData.level || 1;
            const buildType = this.buildingTypes[type];

            let bonus = 1;
            if (type === 'mine' && this.unlockedTech.includes('efficient_mining')) bonus = 1.4;
            if (type === 'farm' && this.unlockedTech.includes('farming_tech')) bonus = 1.67;
            if (type === 'tower' && this.unlockedTech.includes('fortification')) bonus = 1.5;
            if (type === 'house' && this.unlockedTech.includes('population_growth')) bonus = 1.5;

            if (buildType.goldPerDay) this.state.goldPerDay += Math.floor(buildType.goldPerDay * level * bonus);
            if (buildType.energyPerDay) this.state.energyPerDay += Math.floor(buildType.energyPerDay * level * bonus);
            if (buildType.defense) this.state.defense += Math.floor(buildType.defense * level * bonus);
            if (buildType.population) this.state.population += Math.floor(buildType.population * level * bonus);
            if (buildType.storage) this.state.maxStorage += Math.floor(buildType.storage * level);
        });

        // Assign workers
        this.state.freeWorkers = Math.max(0, this.state.population - Object.values(this.workers).reduce((a, b) => a + b, 0));

        // Workers produce resources
        this.state.goldPerDay += this.workers.miners * 4;
        this.state.energyPerDay += this.workers.farmers * 3;
        this.state.materialsPerDay = this.workers.builders * 3;

        // Clamp resources to storage after recalculation
        this.computeAndClampStorage();
    }

    computeAndClampStorage() {
        // Storage tracks combined energy + materials; gold is not stored
        const used = this.state.materials + this.state.energy;
        if (used > this.state.maxStorage) {
            let overflow = used - this.state.maxStorage;
            const reduceMaterials = Math.min(overflow, this.state.materials);
            this.state.materials -= reduceMaterials;
            overflow -= reduceMaterials;
            const reduceEnergy = overflow > 0 ? Math.min(overflow, this.state.energy) : 0;
            if (reduceEnergy > 0) {
                this.state.energy -= reduceEnergy;
                overflow -= reduceEnergy;
            }

            const parts = [];
            if (reduceMaterials > 0) parts.push(`-${reduceMaterials} 🔨`);
            if (reduceEnergy > 0) parts.push(`-${reduceEnergy} ⚡`);
            if (parts.length) {
                const discarded = parts.join(' ');
                this.showNotification(`📦 Storage full! Discarded ${discarded}`, 'error');
                this.showFloatingText(discarded, 0, 3, 0, '#FFA500');
                if (this.loggedResources) {
                    if (reduceMaterials > 0) this.loggedResources.materials = this.state.materials;
                    if (reduceEnergy > 0) this.loggedResources.energy = this.state.energy;
                }
            } else {
                this.showNotification('📦 Storage full! Excess resources discarded', 'error');
            }
        }
        this.state.storage = Math.min(this.state.materials + this.state.energy, this.state.maxStorage);
    }

    assignWorker(job) {
        if (this.state.freeWorkers <= 0) {
            this.showNotification('No free workers!', 'warning');
            return;
        }

        this.workers[job]++;
        this.state.freeWorkers--;
        this.applyTechEffects();
        this.updateUI();
        this.showFloatingText(`+1 ${job}`, 0, 2, 0, '#4a9eff');
        this.playSound(600, 0.1, 'sine');
        this.addLog(`Assigned 1 to ${job}`, 'info');

        // Daily goal: Assign workers
        this.updateDailyGoalProgress('assign', job);
    }

    unassignWorker(job) {
        if (this.workers[job] <= 0) return;

        this.workers[job]--;
        this.state.freeWorkers++;
        this.applyTechEffects();
        this.updateUI();
        this.playSound(600, 0.1, 'sine');
        this.addLog(`Unassigned 1 from ${job}`, 'info');
    }

    buyResource(type, amount = 10) {
        let cost, pricePerUnit;

        if (type === 'energy') {
            pricePerUnit = this.market.energyPrice;
            if (this.unlockedTech.includes('trade_routes')) pricePerUnit = Math.ceil(pricePerUnit * 0.5);
        } else if (type === 'materials') {
            pricePerUnit = this.market.materialsPrice;
            if (this.unlockedTech.includes('trade_routes')) pricePerUnit = Math.ceil(pricePerUnit * 0.5);
        }

        cost = pricePerUnit * amount;

        if (this.state.gold < cost) {
            this.showNotification(`Need ${cost} gold!`);
            this.playSound(200, 0.1, 'square');
            return;
        }

        // Respect storage capacity for energy/materials
        let toAdd = amount;
        if (type === 'energy' || type === 'materials') {
            const available = Math.max(0, this.state.maxStorage - (this.state.materials + this.state.energy));
            toAdd = Math.min(amount, available);
            if (toAdd <= 0) {
                this.showNotification('📦 Storage full! Cannot buy more');
                this.playSound(200, 0.1, 'square');
                return;
            }
            if (toAdd < amount) {
                this.showNotification(`📦 Storage limited: bought ${toAdd}/${amount}`);
            }
        }

        if (!this.spendContext) this.spendContext = { gold: null, energy: null, materials: null, research: null };
        this.spendContext.gold = `buy ${toAdd} ${type}`;

        this.state.gold -= pricePerUnit * toAdd;
        this.state[type] += toAdd;
        this.showFloatingText(`+${amount} ${type}`, 0, 2, 0, '#FFD700');
        this.playSound(700, 0.2, 'sine');

        // Recompute storage after buying
        this.computeAndClampStorage();

        // Market prices fluctuate based on your actions
        if (type === 'energy') this.market.energyPrice = Math.min(5, this.market.energyPrice + 0.5);
        else if (type === 'materials') this.market.materialsPrice = Math.min(8, this.market.materialsPrice + 0.5);

        this.updateUI();
    }

    sellResource(type, amount = 10) {
        if (this.state[type] < amount) {
            this.showNotification(`Not enough ${type}!`);
            this.playSound(200, 0.1, 'square');
            return;
        }

        let pricePerUnit;
        if (type === 'energy') {
            pricePerUnit = Math.floor(this.market.energyPrice * 0.7);
            if (this.unlockedTech.includes('trade_routes')) pricePerUnit = Math.ceil(pricePerUnit * 1.5);
        } else if (type === 'materials') {
            pricePerUnit = Math.floor(this.market.materialsPrice * 0.7);
            if (this.unlockedTech.includes('trade_routes')) pricePerUnit = Math.ceil(pricePerUnit * 1.5);
        }

        const gold = pricePerUnit * amount;

        this.state[type] -= amount;
        this.state.gold += gold;
        if (!this.spendContext) this.spendContext = { gold: null, energy: null, materials: null, research: null };
        this.spendContext[type] = `sold ${amount} ${type} for ${gold}g`;
        this.showFloatingText(`+${gold} gold`, 0, 2, 0, '#FFD700');
        this.playSound(800, 0.2, 'sine');

        // Market prices go down when you sell
        if (type === 'energy') this.market.energyPrice = Math.max(1, this.market.energyPrice - 0.5);
        else if (type === 'materials') this.market.materialsPrice = Math.max(1, this.market.materialsPrice - 0.5);

        // Update storage after selling (frees capacity)
        this.computeAndClampStorage();
        this.updateUI();
    }

    updateSeasonEffects() {
        const seasons = ['🌱 Spring', '☀️ Summer', '🍂 Fall', '❄️ Winter'];
        const seasonEl = document.getElementById('season');
        if (seasonEl) seasonEl.textContent = seasons[this.state.season];

        // Visual seasonal effects - change sky/fog colors
        const seasonColors = [
            { sky: 0x87CEEB, fog: 0x87CEEB }, // Spring - bright blue
            { sky: 0xFFE4B5, fog: 0xFFA500 }, // Summer - warm golden
            { sky: 0xFF8C00, fog: 0xCD853F }, // Fall - orange/brown
            { sky: 0x708090, fog: 0x4682B4 }  // Winter - cold blue-grey
        ];
        const colors = seasonColors[this.state.season];
        this.scene.background = new THREE.Color(colors.sky);
        if (this.scene.fog) {
            this.scene.fog.color.setHex(colors.fog);
        }

        // Set weather based on season
        if (this.state.season === 0) this.weather.type = Math.random() > 0.7 ? 'rain' : 'clear';
        if (this.state.season === 1) this.weather.type = 'clear';
        if (this.state.season === 2) this.weather.type = Math.random() > 0.6 ? 'rain' : 'clear';
        if (this.state.season === 3) this.weather.type = Math.random() > 0.5 ? 'snow' : 'clear';
    }

    updateWeather() {
        if (!this.weather) return;

        // Clear old weather particles
        if (this.weather.particles && this.weather.particles.length > 200) {
            for (let i = 0; i < 50; i++) {
                const p = this.weather.particles.shift();
                if (p) this.scene.remove(p);
            }
        }

        // Initialize particles array if needed
        if (!this.weather.particles) this.weather.particles = [];

        // Add new weather particles
        if (this.weather.type === 'rain' && Math.random() > 0.7) {
            for (let i = 0; i < 3; i++) {
                const geometry = new THREE.CylinderGeometry(0.02, 0.02, 0.3);
                const material = new THREE.MeshBasicMaterial({ color: 0x4169E1, transparent: true, opacity: 0.6 });
                const drop = new THREE.Mesh(geometry, material);
                drop.position.set(
                    (Math.random() - 0.5) * 20,
                    10 + Math.random() * 5,
                    (Math.random() - 0.5) * 20
                );
                drop.velocity = -0.5;
                this.scene.add(drop);
                this.weather.particles.push(drop);
            }
        }

        if (this.weather.type === 'snow' && Math.random() > 0.8) {
            for (let i = 0; i < 2; i++) {
                const geometry = new THREE.SphereGeometry(0.05);
                const material = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
                const flake = new THREE.Mesh(geometry, material);
                flake.position.set(
                    (Math.random() - 0.5) * 20,
                    10 + Math.random() * 5,
                    (Math.random() - 0.5) * 20
                );
                flake.velocity = -0.1;
                this.scene.add(flake);
                this.weather.particles.push(flake);
            }
        }

        // Update weather particles
        for (let i = this.weather.particles.length - 1; i >= 0; i--) {
            const p = this.weather.particles[i];
            p.position.y += p.velocity;
            if (p.position.y < 0) {
                this.scene.remove(p);
                this.weather.particles.splice(i, 1);
            }
        }
    }

    shakeCamera(intensity = 0.3, duration = 0.5) {
        if (!this.cameraShake) this.cameraShake = {};
        this.cameraShake.active = true;
        this.cameraShake.intensity = intensity;
        this.cameraShake.duration = duration;
    }

    updateBuildingGlow() {
        if (!this.buildings) return;

        this.buildings.forEach(building => {
            const type = building.userData.type;
            const buildType = this.buildingTypes[type];

            // Add glow to producing buildings
            if (buildType && (buildType.goldPerDay || buildType.energyPerDay)) {
                if (!building.material.emissive) return;

                const time = Date.now() * 0.001;
                const pulse = Math.sin(time * 2) * 0.5 + 0.5;

                if (buildType.goldPerDay) {
                    building.material.emissive.setHex(0x332200);
                    building.material.emissiveIntensity = pulse * 0.3;
                } else if (buildType.energyPerDay > 0) {
                    building.material.emissive.setHex(0x003322);
                    building.material.emissiveIntensity = pulse * 0.3;
                }
            }
        });
    }

    updateBuildingAnimations() {
        // Clean up old animation particles
        this.buildingAnimations = this.buildingAnimations.filter(p => {
            p.life--;
            if (p.life <= 0) {
                this.scene.remove(p);
                return false;
            }
            // Float upward and fade
            p.position.y += 0.02;
            p.material.opacity = p.life / 60;
            return true;
        });

        // Add smoke/particles from producing buildings (throttled)
        if (Math.random() > 0.7) {
            this.buildings.forEach(building => {
                const type = building.userData.type;
                const buildType = this.buildingTypes[type];

                if (buildType && (buildType.goldPerDay || buildType.energyPerDay > 0)) {
                    // Create smoke particle
                    const geometry = new THREE.SphereGeometry(0.08);
                    const color = buildType.goldPerDay ? 0xFFD700 : 0x88FFFF;
                    const material = new THREE.MeshBasicMaterial({
                        color,
                        transparent: true,
                        opacity: 0.6
                    });
                    const particle = new THREE.Mesh(geometry, material);
                    particle.position.copy(building.position);
                    particle.position.y += buildType.height + 0.2;
                    particle.position.x += (Math.random() - 0.5) * 0.3;
                    particle.position.z += (Math.random() - 0.5) * 0.3;
                    particle.life = 60; // 60 frames
                    this.scene.add(particle);
                    this.buildingAnimations.push(particle);
                }
            });
        }
    }

    createComboBurst() {
        // Create burst particles when combo increases
        if (this.state.combo <= 1) return;

        // Center burst
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const speed = 0.15;
            const particle = this.createParticleObject(
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                0,
                0xFFD700,
                0.3
            );
            particle.position.y = 3;
        }

        // Play ascending combo sound
        this.playSound(600 + this.state.combo * 50, 0.2, 'sine', 0.15);
        this.comboBurstTimer = 30;
    }

    createParticleObject(vx, vy, vz, color, size = 0.1, register = true) {
        const geo = new THREE.SphereGeometry(size, 8, 8);
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true });
        const particle = new THREE.Mesh(geo, mat);
        particle.velocity = { x: vx, y: vy, z: vz };
        particle.life = 1;
        this.scene.add(particle);
        if (register) {
            const maxParticles = 400;
            this.particles.push(particle);
            while (this.particles.length > maxParticles) {
                const old = this.particles.shift();
                if (old) this.scene.remove(old);
            }
        }
        return particle;
    }

    updateTowerRanges() {
        // Visualize tower defense ranges
        this.buildings.forEach(building => {
            const type = building.userData.type;
            if (type === 'tower') {
                // Create subtle range circle
                const radius = 4;
                const geometry = new THREE.BufferGeometry();
                const positions = [];

                for (let i = 0; i < 32; i++) {
                    const angle = (i / 32) * Math.PI * 2;
                    positions.push(
                        building.position.x + Math.cos(angle) * radius,
                        building.position.y + 0.1,
                        building.position.z + Math.sin(angle) * radius
                    );
                }

                const line = new THREE.LineLoop(
                    geometry,
                    new THREE.LineBasicMaterial({ color: 0xFF6B6B, transparent: true, opacity: 0.1 })
                );
                // Optional: add to scene for debugging
            }
        });
    }

    createSkillEffect(skillType, position = { x: 0, y: 3, z: 0 }) {
        // Visual effects for different skills
        switch (skillType) {
            case 'heal':
                // Green cross heal effect
                for (let i = 0; i < 12; i++) {
                    const angle = (i / 12) * Math.PI * 2;
                    const particle = this.createParticleObject(
                        Math.cos(angle) * 0.2,
                        0.1,
                        Math.sin(angle) * 0.2,
                        0x00FF00,
                        0.12
                    );
                    particle.position.copy(position);
                }
                break;

            case 'rush':
                // Yellow speed burst
                for (let i = 0; i < 15; i++) {
                    const angle = (i / 15) * Math.PI * 2;
                    const particle = this.createParticleObject(
                        Math.cos(angle) * 0.25,
                        0.08,
                        Math.sin(angle) * 0.25,
                        0xFFD700,
                        0.15
                    );
                    particle.position.copy(position);
                }
                break;

            case 'bless':
                // Purple blessing effect
                for (let i = 0; i < 20; i++) {
                    const angle = (i / 20) * Math.PI * 2;
                    const particle = this.createParticleObject(
                        Math.cos(angle) * 0.2,
                        0.15,
                        Math.sin(angle) * 0.2,
                        0xFF00FF,
                        0.2
                    );
                    particle.position.copy(position);
                }
                break;
        }
    }

    createWaveDamageEffect() {
        // Radial red burst for incoming wave damage
        const count = 40;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2;
            const speed = 0.2 + Math.random() * 0.1;
            const particle = this.createParticleObject(
                Math.cos(angle) * speed,
                0.15 + Math.random() * 0.1,
                Math.sin(angle) * speed,
                0xff4444,
                0.8
            );
            particle.position.set(0, 3, 0);
            particle.life = 0.8;
        }
    }

    flashScreen(color = 'rgba(255,0,0,0.3)', durationMs = 300) {
        let flash = document.getElementById('screenFlash');
        if (!flash) {
            flash = document.createElement('div');
            flash.id = 'screenFlash';
            flash.style.position = 'fixed';
            flash.style.top = '0';
            flash.style.left = '0';
            flash.style.right = '0';
            flash.style.bottom = '0';
            flash.style.pointerEvents = 'none';
            flash.style.zIndex = '9999';
            document.body.appendChild(flash);
        }
        flash.style.background = color;
        flash.style.opacity = '1';
        flash.style.transition = 'opacity 0.25s ease';
        setTimeout(() => {
            flash.style.opacity = '0';
        }, durationMs);
    }

    createAchievementBurst() {
        // Gold sparkle fan-out for achievements/quests
        const count = 50;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2;
            const speed = 0.25 + Math.random() * 0.12;
            const particle = this.createParticleObject(
                Math.cos(angle) * speed,
                Math.sin(angle * 2) * 0.15,
                Math.sin(angle) * speed,
                0xFFD700,
                0.8
            );
            particle.position.set(0, 3, 0);
            particle.life = 1;
        }
    }

    createAmbientParticles() {
        // Spawn floating ambient particles (dust motes, light)
        if (Math.random() > 0.95 && this.ambientParticles.length < 15) {
            const particle = this.createParticleObject(
                (Math.random() - 0.5) * 0.02,
                0.005,
                (Math.random() - 0.5) * 0.02,
                0xFFFFFF,
                0.05,
                false
            );
            particle.position.set(
                (Math.random() - 0.5) * 15,
                Math.random() * 8 + 2,
                (Math.random() - 0.5) * 15
            );
            particle.life = Math.random() * 0.5 + 0.3;
            this.ambientParticles.push(particle);
        }
    }

    updateAmbientParticles() {
        this.ambientParticles = this.ambientParticles.filter((p, i) => {
            p.life -= 0.005;
            p.material.opacity = p.life * 0.3;

            if (p.life <= 0) {
                this.scene.remove(p);
                return false;
            }
            return true;
        });
    }

    checkMilestones() {
        // Check and celebrate resource milestones
        const goldMilestones = [100, 250, 500, 1000, 2500, 5000];
        const popMilestones = [5, 10, 20, 30, 50];
        const buildingMilestones = [5, 10, 20, 30, 50];

        goldMilestones.forEach(milestone => {
            if (this.state.gold >= milestone && this.milestones.gold < milestone) {
                this.milestones.gold = milestone;
                this.showFloatingText(`${milestone} GOLD!`, 0, 4, 0, '#FFD700');
                this.createParticles(0, 3, 0, 0xFFD700, 30);
                this.playSound(800 + milestone / 10, 0.3, 'sine');
                this.addLog(`💰 Milestone: ${milestone} gold reached!`, 'success');
            }
        });

        popMilestones.forEach(milestone => {
            if (this.state.population >= milestone && this.milestones.population < milestone) {
                this.milestones.population = milestone;
                this.showFloatingText(`${milestone} CITIZENS!`, 0, 4, 0, '#4a9eff');
                this.createParticles(0, 3, 0, 0x4a9eff, 25);
                this.playSound(600, 0.3, 'triangle');
                this.addLog(`👥 Milestone: ${milestone} population reached!`, 'success');
            }
        });

        buildingMilestones.forEach(milestone => {
            if (this.state.buildingsBuilt >= milestone && this.milestones.buildings < milestone) {
                this.milestones.buildings = milestone;
                this.showFloatingText(`${milestone} BUILDINGS!`, 0, 4, 0, '#32CD32');
                this.createParticles(0, 3, 0, 0x32CD32, 25);
                this.playSound(700, 0.3, 'square');
                this.addLog(`🏗️ Milestone: ${milestone} buildings built!`, 'success');
            }
        });
    }

    updateMarketTrends() {
        // Track price changes for visual indicators
        if (this.market.energyPrice > this.lastMarketPrices.energy) {
            this.marketTrends.energy = 1;
        } else if (this.market.energyPrice < this.lastMarketPrices.energy) {
            this.marketTrends.energy = -1;
        } else {
            this.marketTrends.energy = 0;
        }

        if (this.market.materialsPrice > this.lastMarketPrices.materials) {
            this.marketTrends.materials = 1;
        } else if (this.market.materialsPrice < this.lastMarketPrices.materials) {
            this.marketTrends.materials = -1;
        } else {
            this.marketTrends.materials = 0;
        }

        this.lastMarketPrices.energy = this.market.energyPrice;
        this.lastMarketPrices.materials = this.market.materialsPrice;
    }

    triggerRandomEvent() {
        const events = [
            {
                name: 'Traveling Merchant',
                icon: '🛒',
                effect: () => {
                    const discount = 0.5;
                    this.market.energyPrice = Math.ceil(this.market.energyPrice * discount);
                    this.market.materialsPrice = Math.ceil(this.market.materialsPrice * discount);
                    this.addLog('🛒 Merchant: Market prices halved!', 'event');
                    this.showFloatingText('MERCHANT ARRIVED!', 0, 4, 0, '#FFD700');
                    this.playSound(800, 0.3, 'sine', 0.2);
                }
            },
            {
                name: 'Bountiful Harvest',
                icon: '🌾',
                effect: () => {
                    const bonus = 30;
                    this.state.materials += bonus;
                    this.state.energy += bonus;
                    this.addLog(`🌾 Harvest: +${bonus} materials & energy!`, 'event');
                    this.showFloatingText(`+${bonus} RESOURCES!`, 0, 4, 0, '#32CD32');
                    this.playSound(600, 0.3, 'triangle', 0.2);
                    this.createParticles(0, 3, 0, 0x32CD32, 30);
                }
            },
            {
                name: 'Gold Vein Discovered',
                icon: '💎',
                effect: () => {
                    const bonus = 100;
                    this.state.gold += bonus;
                    this.addLog(`💎 Discovery: +${bonus} gold!`, 'event');
                    this.showFloatingText(`+${bonus} GOLD!`, 0, 4, 0, '#FFD700');
                    this.playSound(1000, 0.4, 'square', 0.2);
                    this.createParticles(0, 3, 0, 0xFFD700, 40);
                }
            },
            {
                name: 'Inspiring Speech',
                icon: '📢',
                effect: () => {
                    this.state.combo = Math.min(10, this.state.combo + 2);
                    this.state.comboTimer = 5;
                    this.addLog('📢 Speech: Combo +2!', 'event');
                    this.showFloatingText('MORALE BOOST!', 0, 4, 0, '#FF69B4');
                    this.playSound(700, 0.3, 'sine', 0.2);
                }
            },
            {
                name: 'Refugees Arrive',
                icon: '👥',
                effect: () => {
                    this.state.population += 3;
                    this.state.freeWorkers += 3;
                    this.addLog('👥 Refugees: +3 population!', 'event');
                    this.showFloatingText('+3 WORKERS!', 0, 4, 0, '#4a9eff');
                    this.playSound(500, 0.3, 'sine', 0.2);
                }
            },
            {
                name: 'Research Breakthrough',
                icon: '🔬',
                effect: () => {
                    const bonus = 50;
                    this.state.research += bonus;
                    this.addLog(`🔬 Breakthrough: +${bonus} research!`, 'event');
                    this.showFloatingText(`+${bonus} RESEARCH!`, 0, 4, 0, '#9370DB');
                    this.playSound(900, 0.3, 'sine', 0.2);
                    this.createParticles(0, 3, 0, 0x9370DB, 30);
                }
            }
        ];

        const event = events[Math.floor(Math.random() * events.length)];
        event.effect();
        this.createParticles(0, 3, 0, 0xFFFFFF, 25);
        this.updateUI();
    }

    updateWeather() {
        // Clear old weather particles
        if (this.weather.particles.length > 200) {
            for (let i = 0; i < 50; i++) {
                const p = this.weather.particles.shift();
                if (p) this.scene.remove(p);
            }
        }

        // Add new weather particles
        if (this.weather.type === 'rain' && Math.random() > 0.7) {
            for (let i = 0; i < 3; i++) {
                const geometry = new THREE.CylinderGeometry(0.02, 0.02, 0.3);
                const material = new THREE.MeshBasicMaterial({ color: 0x4169E1, transparent: true, opacity: 0.6 });
                const drop = new THREE.Mesh(geometry, material);
                drop.position.set(
                    (Math.random() - 0.5) * 20,
                    10 + Math.random() * 5,
                    (Math.random() - 0.5) * 20
                );
                drop.velocity = -0.5;
                this.scene.add(drop);
                this.weather.particles.push(drop);
            }
        }

        if (this.weather.type === 'snow' && Math.random() > 0.8) {
            for (let i = 0; i < 2; i++) {
                const geometry = new THREE.SphereGeometry(0.05);
                const material = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
                const flake = new THREE.Mesh(geometry, material);
                flake.position.set(
                    (Math.random() - 0.5) * 20,
                    10 + Math.random() * 5,
                    (Math.random() - 0.5) * 20
                );
                flake.velocity = -0.1;
                this.scene.add(flake);
                this.weather.particles.push(flake);
            }
        }

        // Update weather particles
        for (let i = this.weather.particles.length - 1; i >= 0; i--) {
            const p = this.weather.particles[i];
            p.position.y += p.velocity;
            if (p.position.y < 0) {
                this.scene.remove(p);
                this.weather.particles.splice(i, 1);
            }
        }
    }

    shakeCamera(intensity = 0.3, duration = 0.5) {
        this.cameraShake.active = true;
        this.cameraShake.intensity = intensity;
        this.cameraShake.duration = duration;
    }

    updateBuildingGlow() {
        this.buildings.forEach(building => {
            const type = building.userData.type;
            const buildType = this.buildingTypes[type];

            // Add glow to producing buildings
            if (buildType.goldPerDay || buildType.energyPerDay) {
                if (!building.material.emissive) return;

                const time = Date.now() * 0.001;
                const pulse = Math.sin(time * 2) * 0.5 + 0.5;

                if (buildType.goldPerDay) {
                    building.material.emissive.setHex(0x332200);
                    building.material.emissiveIntensity = pulse * 0.3;
                } else if (buildType.energyPerDay > 0) {
                    building.material.emissive.setHex(0x003322);
                    building.material.emissiveIntensity = pulse * 0.3;
                }
            }
        });
    }

    triggerRandomEvent() {
        const events = [
            {
                name: 'Traveling Merchant',
                icon: '🛒',
                effect: () => {
                    const discount = 0.5;
                    this.market.energyPrice = Math.ceil(this.market.energyPrice * discount);
                    this.market.materialsPrice = Math.ceil(this.market.materialsPrice * discount);
                    this.addLog('🛒 Merchant: Market prices halved!', 'event');
                    this.showFloatingText('MERCHANT ARRIVED!', 0, 4, 0, '#FFD700');
                    this.playSound(800, 0.3, 'sine', 0.2);
                }
            },
            {
                name: 'Bountiful Harvest',
                icon: '🌾',
                effect: () => {
                    const bonus = 30;
                    this.state.materials += bonus;
                    this.state.energy += bonus;
                    this.addLog(`🌾 Harvest: +${bonus} materials & energy!`, 'event');
                    this.showFloatingText(`+${bonus} RESOURCES!`, 0, 4, 0, '#32CD32');
                    this.playSound(600, 0.3, 'triangle', 0.2);
                    this.createParticles(0, 3, 0, 0x32CD32);
                }
            },
            {
                name: 'Gold Vein Discovered',
                icon: '💎',
                effect: () => {
                    const bonus = 100;
                    this.state.gold += bonus;
                    this.addLog(`💎 Discovery: +${bonus} gold!`, 'event');
                    this.showFloatingText(`+${bonus} GOLD!`, 0, 4, 0, '#FFD700');
                    this.playSound(1000, 0.4, 'square', 0.2);
                    this.createParticles(0, 3, 0, 0xFFD700);
                }
            },
            {
                name: 'Inspiring Speech',
                icon: '📢',
                effect: () => {
                    this.state.combo = Math.min(10, this.state.combo + 2);
                    this.state.comboTimer = 5;
                    this.addLog('📢 Speech: Combo +2!', 'event');
                    this.showFloatingText('MORALE BOOST!', 0, 4, 0, '#FF69B4');
                    this.playSound(700, 0.3, 'sine', 0.2);
                }
            },
            {
                name: 'Refugees Arrive',
                icon: '👥',
                effect: () => {
                    this.state.population += 3;
                    this.state.freeWorkers += 3;
                    this.addLog('👥 Refugees: +3 population!', 'event');
                    this.showFloatingText('+3 WORKERS!', 0, 4, 0, '#4a9eff');
                    this.playSound(500, 0.3, 'sine', 0.2);
                }
            }
        ];

        const event = events[Math.floor(Math.random() * events.length)];
        event.effect();
        this.createParticles(0, 3, 0, 0xFFFFFF);
    }

    processWave() {
        this.wave.daysUntil--;

        if (this.wave.daysUntil === 5 && !this.wave.warned) {
            // Warn player 5 days before
            this.wave.warned = true;
            const waveNumber = document.getElementById('waveNumber');
            const waveDays = document.getElementById('waveDays');
            const waveStrength = document.getElementById('waveStrength');
            const currentDefense = document.getElementById('currentDefense');
            const waveWarning = document.getElementById('waveWarning');

            if (waveNumber) waveNumber.textContent = this.wave.current;
            if (waveDays) waveDays.textContent = this.wave.daysUntil;
            if (waveStrength) waveStrength.textContent = this.wave.strength;
            if (currentDefense) currentDefense.textContent = this.state.defense;
            if (waveWarning) {
                waveWarning.textContent = `⚠️ Wave ${this.wave.current} incoming in 5 days!`;
                waveWarning.style.display = 'block';
                waveWarning.style.opacity = '0';
                waveWarning.style.transition = 'opacity 0.4s ease';
                requestAnimationFrame(() => waveWarning.style.opacity = '1');
            }

            this.showNotification(`⚠️ Wave ${this.wave.current} incoming in 5 days!`);
            this.playSound(400, 0.6, 'sawtooth');
        }

        if (this.wave.daysUntil <= 0) {
            // Wave attacks!
            const damage = Math.max(10, this.wave.strength - this.state.defense);
            this.state.health -= damage;

            this.showNotification(`⚔️ Wave ${this.wave.current} attacked! -${damage} HP`);
            this.showFloatingText(`-${damage} HP!`, 0, 3, 0, '#ff0000');
            this.playSound(300, 0.7, 'sawtooth');
            this.shakeCamera(0.8, 1.0);
            this.createWaveDamageEffect();
            this.flashScreen('rgba(255,0,0,0.35)', 300);

            // Create multiple explosions
            for (let i = 0; i < 5; i++) {
                setTimeout(() => {
                    const x = (Math.random() - 0.5) * 10;
                    const z = (Math.random() - 0.5) * 10;
                    this.createParticles(x, 2, z, 0xff0000);
                }, i * 200);
            }

            if (this.state.defense >= this.wave.strength) {
                const reward = this.wave.current * 20;
                this.state.gold += reward;
                this.showNotification(`✅ Wave defended! +${reward} gold bonus!`);
                this.showFloatingText(`+${reward}g DEFENSE!`, 0, 4, 0, '#00ff00');
                this.playSound(1200, 0.5, 'square');
            }

            // Setup next wave
            this.wave.current++;
            this.wave.daysUntil = 15;
            this.wave.strength = Math.floor(this.wave.strength * 1.4);
            this.wave.warned = false;

            if (this.state.health <= 0) {
                this.gameOver();
            }
        }
    }

    updateDayNightCycle() {
        // Update sun position and light based on time of day (0-1)
        const totalDuration = this.dayLengthMs / this.timeSpeed;
        const elapsed = totalDuration - this.timeRemaining;
        const timeOfDay = Math.min(Math.max(elapsed / totalDuration, 0), 1);
        const isNight = timeOfDay > 0.75 || timeOfDay < 0.25; // Night from 75%-25% (6pm-6am)
        const sunProgress = Math.sin(timeOfDay * Math.PI);

        if (this.sunLight) {
            this.sunLight.position.set(10, Math.max(2, 20 * sunProgress), 10);
            this.sunLight.intensity = Math.max(0.2, 0.8 * sunProgress);
        }

        // Darken scene at night
        if (this.scene) {
            const nightAmount = isNight ? 0.5 : 0;
            this.scene.fog.color.lerp(new THREE.Color(0x1a1a3a), nightAmount);
        }
    }

    nextDay() {
        this.state.day++;
        // Reset day timer/clock state
        this.dayStartTime = Date.now();
        this.timeRemaining = this.dayLengthMs / this.timeSpeed;
        // Reset usage tracking for new day
        this.state.goldUsed = 0;
        this.state.energyUsed = 0;
        this.state.materialsUsed = 0;
        this.state.workersUsed = 0;
        // Log day start
        const seasonNames = ['🌱 Spring', '☀️ Summer', '🍂 Fall', '❄️ Winter'];
        this.addLog(`━━━ 📅 Day ${this.state.day} Started (${seasonNames[this.state.season]}) ━━━`, 'day');

        // New daily goal each day (deterministic)
        this.initDailyGoal();

        // Apply season effects
        let seasonMultiplier = 1;
        const seasonEffects = [1, 1.2, 1.2, 0.8]; // Spring normal, Summer +20% energy, Fall +20% gold, Winter -20%

        // Change season every 10 days
        if (this.state.day % 10 === 0) {
            this.state.season = (this.state.season + 1) % 4;
            const seasonNames = ['🌱 Spring', '☀️ Summer', '🍂 Fall', '❄️ Winter'];
            this.showNotification(`Season changed to ${seasonNames[this.state.season]}`);
            this.updateSeasonEffects();
        }

        // Apply blessing bonus
        let incomeMultiplier = 1;
        if (this.state.blessedDays > 0) {
            incomeMultiplier = 2;
            this.state.blessedDays--;
            if (this.state.blessedDays === 0) {
                this.showNotification(`✨ Blessing ended`);
            }
        }

        // Worker production
        this.state.gold += this.workers.miners * 4;
        this.state.energy += this.workers.farmers * 3;
        this.state.materials += this.workers.builders * 3;
        this.state.research += this.workers.researchers * 5;

        // Daily goal progress for gold-type
        this.updateDailyGoalProgress('gold');

        // Daily income (with multipliers)
        let goldGain = this.state.goldPerDay * incomeMultiplier;
        let energyGain = this.state.energyPerDay * incomeMultiplier;

        // Apply season effects
        if (this.state.season === 1) energyGain = Math.floor(energyGain * 1.2); // Summer
        if (this.state.season === 2) goldGain = Math.floor(goldGain * 1.2); // Fall
        if (this.state.season === 3) {
            goldGain = Math.floor(goldGain * 0.8); // Winter penalty
            energyGain = Math.floor(energyGain * 0.8);
        }

        this.state.gold += goldGain;
        this.state.energy += energyGain;

        // Log income
        if (goldGain > 0) this.addLog(`+${goldGain} 💰 Gold (daily income)`, 'income');
        if (energyGain > 0) this.addLog(`+${energyGain} ⚡ Energy (daily income)`, 'income');

        // Show income as floating text
        if (goldGain > 0) this.showFloatingText(`+${goldGain}💰`, -2, 2, 0, '#FFD700');
        if (energyGain > 0) this.showFloatingText(`+${energyGain}⚡`, 2, 2, 0, '#00ff00');

        // Resource consumption
        const foodCost = Math.floor(this.state.population / 2);
        if (!this.spendContext) this.spendContext = { gold: null, energy: null, materials: null, research: null };
        if (foodCost > 0) this.spendContext.energy = 'population food cost';
        this.state.energy -= foodCost;
        this.state.energyUsed += foodCost; // Track usage

        // Log energy deficit if any
        if (this.state.energy < 0) {
            this.addLog(`⚠️ Energy deficit! -20 HP from starvation`, 'warning');
        }

        // Apply storage limits after all changes
        this.computeAndClampStorage();

        // Track peak gold
        if (this.state.gold > this.state.peakGold) {
            this.state.peakGold = this.state.gold;
        }

        // Check if combo increased
        const prevCombo = this.state.combo;

        // Update combo timer
        if (this.state.comboTimer > 0) {
            this.state.comboTimer--;
            if (this.state.comboTimer === 0) {
                this.state.combo = 1;
            }
        }

        // Update power cooldowns
        Object.keys(this.powers).forEach(key => {
            if (this.powers[key].cooldown > 0) {
                this.powers[key].cooldown--;
            }
        });

        // Update quest progress
        this.updateQuestProgress('day');

        // Random events (25% chance after day 5)
        if (this.state.day >= this.nextEventDay && Math.random() > 0.75) {
            this.triggerRandomEvent();
            this.nextEventDay = this.state.day + Math.floor(Math.random() * 5) + 3; // 3-7 days until next chance
        }

        // Process enemy waves (strategic, not random!)
        this.processWave();

        // Market price fluctuations (small, predictable)
        if (this.state.day % 5 === 0) {
            this.market.energyPrice = Math.max(1, Math.min(5, this.market.energyPrice + (Math.random() > 0.5 ? 0.5 : -0.5)));
            this.market.materialsPrice = Math.max(1, Math.min(8, this.market.materialsPrice + (Math.random() > 0.5 ? 0.5 : -0.5)));
            this.updateMarketTrends();
        }

        // Check for milestones
        this.checkMilestones();

        // Check lose conditions
        if (this.state.energy < 0) {
            this.state.health -= 20;
            this.showFloatingText(`-20 HP`, 0, 2, -2, '#ff0000');
        }
        if (this.state.gold < 0) {
            this.state.health -= 15;
            this.showFloatingText(`-15 HP`, 0, 2, 2, '#ff0000');
        }
        if (this.state.health <= 0) {
            this.gameOver();
        }

        this.checkAchievements();
        this.updateUI();
        this.updateDailyGoalUI();
    }

    // === Daily Goals (deterministic, non-random) ===
    initDailyGoal() {
        const d = this.state.day % 3;
        if (d === 1) {
            this.dailyGoal = { type: 'build', target: 1, progress: 0, reward: { gold: 60 }, text: 'Build 1 structure today', icon: '🏗️' };
        } else if (d === 2) {
            this.dailyGoal = { type: 'gold', target: 120, progress: 0, reward: { research: 20 }, text: 'Reach 120 gold today', icon: '💰' };
        } else {
            this.dailyGoal = { type: 'assign', target: 1, progress: 0, reward: { materials: 20 }, text: 'Assign 1 worker today', icon: '👷' };
        }
        this.updateDailyGoalUI();
    }

    updateDailyGoalProgress(action, value) {
        const goal = this.dailyGoal;
        if (!goal || !goal.type) return;

        switch (goal.type) {
            case 'build':
                if (action === 'build') goal.progress++;
                break;
            case 'gold':
                if (action === 'gold') goal.progress = this.state.gold;
                break;
            case 'assign':
                if (action === 'assign') goal.progress++;
                break;
        }

        this.updateDailyGoalUI();
        if (!this.dailyGoal) return;
        if (goal.type === 'build' && goal.progress >= goal.target) {
            this.completeDailyGoal();
        }
        if (goal.type === 'assign' && goal.progress >= goal.target) {
            this.completeDailyGoal();
        }
        if (goal.type === 'gold' && goal.progress >= goal.target) {
            this.completeDailyGoal();
        }
    }

    updateDailyGoalUI() {
        const textEl = document.getElementById('dailyText');
        const barEl = document.getElementById('dailyBar');
        if (!textEl || !barEl || !this.dailyGoal) return;
        const progress = this.dailyGoal.type === 'gold' ?
            Math.min(1, this.state.gold / this.dailyGoal.target) :
            Math.min(1, this.dailyGoal.progress / this.dailyGoal.target);
        textEl.textContent = `${this.dailyGoal.icon} ${this.dailyGoal.text}`;
        barEl.style.width = Math.floor(progress * 100) + '%';
    }

    completeDailyGoal() {
        if (!this.dailyGoal) return;
        const r = this.dailyGoal.reward || {};
        if (r.gold) this.state.gold += r.gold;
        if (r.research) this.state.research += r.research;
        if (r.materials) this.state.materials += r.materials;
        this.showNotification(`✅ Daily Goal Complete! +${r.gold || r.research || r.materials} reward`);
        this.showFloatingText('DAILY COMPLETE!', 0, 4, 0, '#32CD32');
        this.playSound(1400, 0.4, 'square');
        this.createParticles(0, 3, 0, 0x32CD32);
        // Prevent double completion within the same day
        this.dailyGoal = null;
        this.updateDailyGoalUI();
    }

    addLog(message, type = 'info') {
        const timestamp = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        this.gameLog.unshift({ text: `[${timestamp}] ${message}`, type });
        if (this.gameLog.length > this.maxLogEntries) {
            this.gameLog.pop();
        }
        this.renderGameLog();
        // If log container isn't ready yet (first interactions during load), retry once shortly after
        if (!document.getElementById('gameLog') && !this._logRetryScheduled) {
            this._logRetryScheduled = true;
            setTimeout(() => {
                this._logRetryScheduled = false;
                this.renderGameLog();
            }, 100);
        }
    }

    renderGameLog() {
        const logEl = document.getElementById('gameLog');
        if (!logEl) return;
        logEl.innerHTML = this.gameLog.map(entry => {
            let bgColor = '#1a1a2e';
            let borderLeft = '4px solid #666';

            if (entry.type === 'build') {
                bgColor = '#0a2a1a';
                borderLeft = '4px solid #32CD32';
            } else if (entry.type === 'income') {
                bgColor = '#1a2a0a';
                borderLeft = '4px solid #FFD700';
            } else if (entry.type === 'expense') {
                bgColor = '#2a0a0a';
                borderLeft = '4px solid #FF6B6B';
            } else if (entry.type === 'event') {
                bgColor = '#1a0a2a';
                borderLeft = '4px solid #FF69B4';
            } else if (entry.type === 'success') {
                bgColor = '#0a2a2a';
                borderLeft = '4px solid #00FFFF';
            } else if (entry.type === 'error') {
                bgColor = '#2a0a0a';
                borderLeft = '4px solid #FF0000';
            } else if (entry.type === 'warning') {
                bgColor = '#2a1a0a';
                borderLeft = '4px solid #FFA500';
            } else if (entry.type === 'day') {
                bgColor = '#1a1a3a';
                borderLeft = '4px solid #4a9eff';
            }

            return `<div class="log-entry ${entry.type}" style="background: ${bgColor}; border-left: ${borderLeft}; padding: 8px; margin: 2px 0; border-radius: 3px;">${entry.text}</div>`;
        }).join('');
    }

    showNotification(message, type = 'info') {
        // Special handling for critical messages - use floating display
        if (message.includes('EMPIRE FALLEN') || (message.includes('Wave') && message.includes('incoming'))) {
            const notification = document.createElement('div');
            notification.style.position = 'fixed';
            notification.style.top = '50%';
            notification.style.left = '50%';
            notification.style.transform = 'translate(-50%, -50%)';
            notification.style.background = 'rgba(255, 50, 50, 0.95)';
            notification.style.padding = '20px 40px';
            notification.style.borderRadius = '12px';
            notification.style.border = '3px solid #ff6b6b';
            notification.style.color = '#fff';
            notification.style.fontSize = '24px';
            notification.style.fontWeight = 'bold';
            notification.style.zIndex = '9999';
            notification.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.8)';
            notification.textContent = message;
            document.body.appendChild(notification);
            setTimeout(() => notification.remove(), 3000);
        }

        // All notifications go to game log
        this.addLog(message, type || 'info');
    }

    updateUI() {
        if (!this.lastResources) {
            this.lastResources = {
                gold: this.state.gold,
                energy: this.state.energy,
                materials: this.state.materials
            };
        }
        // Safe element update helper with color effects (lazy caches elements)
        const updateElement = (id, value) => {
            if (!this.uiCache) this.uiCache = { el: {} };
            let el = this.uiCache.el[id];
            if (!el) {
                el = document.getElementById(id);
                if (el) this.uiCache.el[id] = el;
            }
            if (!el) return;
            el.textContent = value;

            // Add color effects based on resource type
            if (id === 'gold') {
                el.style.color = value > this.state.peakGold * 0.8 ? '#FFD700' : value > 50 ? '#90EE90' : '#FF6B6B';
            } else if (id === 'energy') {
                el.style.color = value > 50 ? '#00FF00' : value > 20 ? '#FFD700' : '#FF6B6B';
            } else if (id === 'materials') {
                el.style.color = value > 30 ? '#87CEEB' : value > 10 ? '#FFD700' : '#FF6B6B';
            } else if (id === 'research') {
                el.style.color = value > 100 ? '#E6E6FA' : '#A9A9A9';
            } else if (id === 'defense') {
                el.style.color = value > 20 ? '#FFD700' : value > 5 ? '#FFA500' : '#FF6B6B';
            } else if (id === 'population') {
                el.style.color = value > 20 ? '#90EE90' : value > 10 ? '#FFD700' : '#FFA500';
            }
        };

        updateElement('day', this.state.day);
        updateElement('dayValue', this.state.day);
        updateElement('dayValueTop', this.state.day);
        updateElement('gold', this.state.gold);
        updateElement('energy', this.state.energy);
        updateElement('materials', this.state.materials);
        updateElement('research', this.state.research);
        updateElement('freeWorkers', this.state.freeWorkers);
        updateElement('defense', this.state.defense);
        updateElement('defenseValue', this.state.defense);
        updateElement('population', this.state.population);
        updateElement('storage', `${this.state.storage}/${this.state.maxStorage}`);

        // Dynamic health display with color and effects
        const healthEl = document.getElementById('health');
        if (healthEl) {
            healthEl.textContent = this.state.health;
            const healthPercent = this.state.health / 100;

            if (healthPercent > 0.75) {
                // High health: green and shiny
                healthEl.style.color = '#32CD32';
                healthEl.style.textShadow = '0 0 10px #32CD32, 0 0 20px #00FF00';
                healthEl.style.animation = 'none';
            } else if (healthPercent > 0.5) {
                // Medium health: yellow
                healthEl.style.color = '#FFD700';
                healthEl.style.textShadow = '0 0 8px #FFD700';
                healthEl.style.animation = 'none';
            } else if (healthPercent > 0.25) {
                // Low health: orange with pulse
                healthEl.style.color = '#FFA500';
                healthEl.style.textShadow = '0 0 8px #FFA500';
                healthEl.style.animation = 'pulse 1s ease-in-out infinite';
            } else {
                // Critical health: red with intense pulse
                healthEl.style.color = '#ff6b6b';
                healthEl.style.textShadow = '0 0 12px #ff6b6b, 0 0 24px #ff0000';
                healthEl.style.animation = 'pulse 0.5s ease-in-out infinite';
            }
        }

        const healthBar = document.getElementById('healthBar');
        if (healthBar) healthBar.style.width = this.state.health + '%';

        // Low resource warning pulse + gain/loss anim
        const energyEl = document.getElementById('energy');
        if (energyEl) {
            energyEl.style.animation = this.state.energy < 10 ? 'pulse 0.6s ease-in-out infinite' : '';
            energyEl.style.textShadow = this.state.energy < 10 ? '0 0 8px #FF6B6B' : '';
            // Animate gain/loss
            if (this.state.energy !== this.lastResources.energy) {
                const gain = this.state.energy > this.lastResources.energy;
                energyEl.style.transform = gain ? 'scale(1.08)' : 'scale(0.94)';
                energyEl.style.transition = 'transform 0.2s, color 0.2s';
                setTimeout(() => energyEl.style.transform = 'scale(1)', 200);
            }
            const energyLow = document.getElementById('energyLow');
            if (energyLow) energyLow.style.display = this.state.energy < 10 ? 'inline-block' : 'none';
        }
        const goldEl = document.getElementById('gold');
        if (goldEl) {
            goldEl.style.animation = this.state.gold < 20 ? 'pulse 0.6s ease-in-out infinite' : '';
            goldEl.style.textShadow = this.state.gold < 20 ? '0 0 8px #FF6B6B' : '';
            if (this.state.gold !== this.lastResources.gold) {
                const gain = this.state.gold > this.lastResources.gold;
                goldEl.style.transform = gain ? 'scale(1.08)' : 'scale(0.94)';
                goldEl.style.transition = 'transform 0.2s, color 0.2s';
                setTimeout(() => goldEl.style.transform = 'scale(1)', 200);
            }
            const goldLow = document.getElementById('goldLow');
            if (goldLow) goldLow.style.display = this.state.gold < 20 ? 'inline-block' : 'none';
        }
        const materialsEl = document.getElementById('materials');
        if (materialsEl && this.state.materials !== this.lastResources.materials) {
            const gain = this.state.materials > this.lastResources.materials;
            materialsEl.style.transform = gain ? 'scale(1.08)' : 'scale(0.94)';
            materialsEl.style.transition = 'transform 0.2s, color 0.2s';
            setTimeout(() => materialsEl.style.transform = 'scale(1)', 200);
        }
        const materialsLow = document.getElementById('materialsLow');
        if (materialsLow) materialsLow.style.display = this.state.materials < 10 ? 'inline-block' : 'none';

        // Log resource drops since last UI update (captures consumptions)
        if (!this.loggedResources) {
            this.loggedResources = { gold: this.state.gold, energy: this.state.energy, materials: this.state.materials };
        }
        const logDrop = (key, symbol) => {
            const prev = this.loggedResources[key] ?? 0;
            const curr = this.state[key];
            if (curr < prev) {
                const delta = prev - curr;
                const ctx = (this.spendContext && this.spendContext[key]) ? ` (${this.spendContext[key]})` : '';
                this.addLog(`-${delta} ${symbol}${ctx}`, 'expense');
            }
            if (this.spendContext && this.spendContext[key]) this.spendContext[key] = null;
            this.loggedResources[key] = curr;
        };
        logDrop('gold', '💰');
        logDrop('energy', '⚡');
        logDrop('materials', '🔨');

        // Next-day expected deductions
        const formatDelta = (delta) => {
            if (!delta) return '';
            const sign = delta > 0 ? '+' : '';
            return `(${sign}${delta})`;
        };
        const setNext = (id, delta) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.textContent = formatDelta(delta);
            el.style.color = delta >= 0 ? '#7CFC00' : '#ff6b6b';
        };

        // Mirror the nextDay math without mutating state
        let incomeMultiplier = this.state.blessedDays > 0 ? 2 : 1;
        let goldGain = Math.floor(this.state.goldPerDay * incomeMultiplier);
        let energyGain = Math.floor(this.state.energyPerDay * incomeMultiplier);
        let materialsGain = Math.floor(this.state.materialsPerDay * incomeMultiplier);

        const workerGold = this.workers.miners * 4;
        const workerEnergy = this.workers.farmers * 3;
        const workerMaterials = this.workers.builders * 3;
        const workerResearch = this.workers.researchers * 5;

        if (this.state.season === 1) energyGain = Math.floor(energyGain * 1.2); // Summer
        if (this.state.season === 2) goldGain = Math.floor(goldGain * 1.2); // Fall
        if (this.state.season === 3) {
            goldGain = Math.floor(goldGain * 0.8);
            energyGain = Math.floor(energyGain * 0.8);
        }

        const foodCost = Math.floor(this.state.population / 2);

        let goldForecast = workerGold + goldGain;
        let energyForecast = workerEnergy + energyGain - foodCost;
        let materialsForecast = workerMaterials + materialsGain;
        const researchForecast = workerResearch; // Only workers produce research per day

        // Predict clamp from storage cap (materials-first discard, then energy)
        const currEnergy = this.state.energy;
        const currMaterials = this.state.materials;
        let projectedEnergy = currEnergy + energyForecast;
        let projectedMaterials = currMaterials + materialsForecast;
        let projectedTotal = projectedEnergy + projectedMaterials;
        if (projectedTotal > this.state.maxStorage) {
            let overflow = projectedTotal - this.state.maxStorage;
            const reduceMaterials = Math.min(overflow, projectedMaterials);
            projectedMaterials -= reduceMaterials;
            overflow -= reduceMaterials;
            const reduceEnergy = overflow > 0 ? Math.min(overflow, projectedEnergy) : 0;
            projectedEnergy -= reduceEnergy;
        }

        // Recompute deltas after clamp so forecast matches actual outcome
        energyForecast = projectedEnergy - currEnergy;
        materialsForecast = projectedMaterials - currMaterials;

        setNext('goldNext', goldForecast);
        setNext('energyNext', energyForecast);
        setNext('materialsNext', materialsForecast);
        setNext('researchNext', researchForecast);

        const storageEl = document.getElementById('storage');
        if (storageEl) {
            storageEl.textContent = `${this.state.storage}/${this.state.maxStorage}`;
            const ratio = this.state.maxStorage > 0 ? this.state.storage / this.state.maxStorage : 0;
            storageEl.style.color = ratio >= 0.95 ? '#ff6b6b' : ratio >= 0.8 ? '#FFD700' : '#FFD700';
            storageEl.style.textShadow = ratio >= 0.95 ? '0 0 8px #ff6b6b' : ratio >= 0.8 ? '0 0 6px #FFD700' : '';
            const storageWarn = document.getElementById('storageWarn');
            if (storageWarn) {
                const isFull = ratio >= 0.99;
                storageWarn.textContent = isFull ? 'FULL' : 'HIGH';
                storageWarn.style.display = ratio >= 0.9 ? 'inline-block' : 'none';
                storageWarn.title = `Storage ${this.state.storage}/${this.state.maxStorage}. Build a warehouse or sell excess.`;
            }
        }

        this.lastResources.gold = this.state.gold;
        this.lastResources.energy = this.state.energy;
        this.lastResources.materials = this.state.materials;

        updateElement('score', this.state.score);

        // Enhanced combo display with pulsing glow
        const comboEl = document.getElementById('combo');
        if (comboEl) {
            comboEl.textContent = `x${this.state.combo}`;
            if (this.state.combo > 1) {
                const pulse = Math.sin(Date.now() / 250) * 0.15 + 0.85;
                const scale = (1 + Math.min(this.state.combo * 0.05, 0.5)) * pulse;
                comboEl.style.color = '#FFD700';
                comboEl.style.textShadow = '0 0 12px #FFD700, 0 0 24px #FFA500';
                comboEl.style.transform = `scale(${scale})`;
                comboEl.style.transition = 'all 0.1s ease';
            } else {
                comboEl.style.color = '#FFD700';
                comboEl.style.textShadow = '0 2px 4px rgba(0, 0, 0, 0.5)';
                comboEl.style.transform = 'scale(1)';
                comboEl.style.transition = 'all 0.3s ease';
            }
        }

        // Update season
        const seasons = ['🌱 Spring', '☀️ Summer', '🍂 Fall', '❄️ Winter'];
        updateElement('season', seasons[this.state.season]);

        // Prominent Day badge
        const dayBadge = document.getElementById('dayBadgeValue');
        if (dayBadge) dayBadge.textContent = this.state.day;

        // Update next wave day
        if (this.wave) {
            const nextWaveDay = this.state.day + this.wave.daysUntil;
            updateElement('nextWaveDay', nextWaveDay);
        }

        // Update market prices with trend indicators
        const hasTrade = this.unlockedTech && this.unlockedTech.includes('trade_routes');

        // Energy prices with trends
        const energyTrend = this.marketTrends.energy;
        const energyArrow = energyTrend === 1 ? ' ▲' : energyTrend === -1 ? ' ▼' : '';
        const energyColor = energyTrend === 1 ? '#ff6b6b' : energyTrend === -1 ? '#32CD32' : '#fff';

        const energyBuyEl = document.getElementById('energyBuyPrice');
        if (energyBuyEl) {
            energyBuyEl.textContent = (hasTrade ? Math.ceil(this.market.energyPrice * 0.5) : this.market.energyPrice) + energyArrow;
            energyBuyEl.style.color = energyColor;
        }

        const energySellEl = document.getElementById('energySellPrice');
        if (energySellEl) {
            energySellEl.textContent = (hasTrade ? Math.ceil(this.market.energyPrice * 0.7 * 1.5) : Math.floor(this.market.energyPrice * 0.7)) + energyArrow;
            energySellEl.style.color = energyColor;
        }

        // Materials prices with trends
        const materialsTrend = this.marketTrends.materials;
        const materialsArrow = materialsTrend === 1 ? ' ▲' : materialsTrend === -1 ? ' ▼' : '';
        const materialsColor = materialsTrend === 1 ? '#ff6b6b' : materialsTrend === -1 ? '#32CD32' : '#fff';

        const materialsBuyEl = document.getElementById('materialsBuyPrice');
        if (materialsBuyEl) {
            materialsBuyEl.textContent = (hasTrade ? Math.ceil(this.market.materialsPrice * 0.5) : this.market.materialsPrice) + materialsArrow;
            materialsBuyEl.style.color = materialsColor;
        }

        const materialsSellEl = document.getElementById('materialsSellPrice');
        if (materialsSellEl) {
            materialsSellEl.textContent = (hasTrade ? Math.ceil(this.market.materialsPrice * 0.7 * 1.5) : Math.floor(this.market.materialsPrice * 0.7)) + materialsArrow;
            materialsSellEl.style.color = materialsColor;
        }

        // Update worker assignments
        if (this.workers) {
            updateElement('minersCount', this.workers.miners);
            updateElement('farmersCount', this.workers.farmers);
            updateElement('researchersCount', this.workers.researchers);
            updateElement('buildersCount', this.workers.builders);

            const disableBtn = (id, disabled) => { const el = document.getElementById(id); if (el) el.disabled = disabled; };
            // Disable minus when 0, disable plus when no free workers
            disableBtn('minersMinus', this.workers.miners <= 0);
            disableBtn('farmersMinus', this.workers.farmers <= 0);
            disableBtn('researchersMinus', this.workers.researchers <= 0);
            disableBtn('buildersMinus', this.workers.builders <= 0);
            disableBtn('minersPlus', this.state.freeWorkers <= 0);
            disableBtn('farmersPlus', this.state.freeWorkers <= 0);
            disableBtn('researchersPlus', this.state.freeWorkers <= 0);
            disableBtn('buildersPlus', this.state.freeWorkers <= 0);
        }

        // Update build buttons (cache to avoid repeated DOM queries)
        if (!this.cachedBuildButtons) {
            this.cachedBuildButtons = Array.from(document.querySelectorAll('.build-btn'));
        }
        this.cachedBuildButtons.forEach(btn => {
            const type = btn.dataset.type;
            if (type && this.buildingTypes && this.buildingTypes[type]) {
                const buildType = this.buildingTypes[type];
                const cost = buildType.cost;
                const materialCost = buildType.materialCost || 0;
                const hasFactory = type === 'factory' && this.unlockedTech && this.unlockedTech.includes('mass_production');
                const adjustedMaterials = hasFactory ? Math.max(0, materialCost - 30) : materialCost;
                btn.disabled = this.state.gold < cost || this.state.materials < adjustedMaterials;
            }
        });

        // Update power buttons (cache references once)
        if (this.powers) {
            if (!this.cachedPowerButtons) {
                this.cachedPowerButtons = {
                    heal: document.getElementById('healPower'),
                    rush: document.getElementById('rushPower'),
                    bless: document.getElementById('blessPower')
                };
            }

            const healBtn = this.cachedPowerButtons.heal;
            const rushBtn = this.cachedPowerButtons.rush;
            const blessBtn = this.cachedPowerButtons.bless;

            if (healBtn) healBtn.disabled = this.state.gold < this.powers.heal.cost || this.powers.heal.cooldown > 0;
            if (rushBtn) rushBtn.disabled = this.state.gold < this.powers.rush.cost || this.powers.rush.cooldown > 0;
            if (blessBtn) blessBtn.disabled = this.state.gold < this.powers.bless.cost || this.powers.bless.cooldown > 0;

            updateElement('healCost', this.powers.heal.cooldown > 0 ? `${this.powers.heal.cooldown}d` : `${this.powers.heal.cost}g`);
            updateElement('rushCost', this.powers.rush.cooldown > 0 ? `${this.powers.rush.cooldown}d` : `${this.powers.rush.cost}g`);
            updateElement('blessCost', this.powers.bless.cooldown > 0 ? `${this.powers.bless.cooldown}d` : `${this.powers.bless.cost}g`);
        }

        // Update quest progress
        this.updateQuestProgress('gold');
        this.updateQuestProgress('population');

        // Refresh research panel to reflect current research points
        // Ensures tech buttons enable/disable as research accumulates
        if (typeof this.updateResearchUI === 'function') {
            this.updateResearchUI();
        }
    }

    gameOver() {
        this.isGameOver = true;
        document.getElementById('finalDay').textContent = this.state.day;
        document.getElementById('peakGold').textContent = this.state.peakGold;
        document.getElementById('buildingsBuilt').textContent = this.state.buildingsBuilt;
        document.getElementById('gameOver').style.display = 'block';

        // Disable all game controls
        this.isPaused = true;
        if (this.dayTimerId) {
            clearInterval(this.dayTimerId);
            this.dayTimerId = null;
        }

        // Disable all buttons
        document.querySelectorAll('.sidebar-button, .build-btn, button').forEach(btn => {
            if (btn.id !== 'restartBtn' && btn.id !== 'btnNewGame') {
                btn.disabled = true;
                btn.style.opacity = '0.3';
                btn.style.cursor = 'not-allowed';
            }
        });

        // Disable camera controls
        this.keys = {};

        // Clear any building selection
        this.cancelBuild();

        // Clear particles and effects
        this.particles.forEach(p => this.scene.remove(p));
        this.particles = [];
        this.floatingTexts = [];
        this.buildingAnimations.forEach(p => this.scene.remove(p));
        this.buildingAnimations = [];
    }

    saveGame() {
        try {
            const saveData = {
                state: this.state,
                buildings: this.buildings.map(b => ({
                    type: b.userData.type,
                    level: b.userData.level,
                    pos: { x: b.position.x, y: b.position.y, z: b.position.z }
                })),
                workers: this.workers,
                technologies: this.unlockedTech,
                market: this.market,
                wave: this.wave,
                gameLog: this.gameLog,
                savedAt: new Date().toISOString()
            };

            // Download as file
            const dataStr = JSON.stringify(saveData, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `tycoon-save-day${this.state.day}.json`;
            link.click();
            URL.revokeObjectURL(url);

            this.addLog('Game saved to file!', 'success');
            this.showNotification('💾 Game Saved!');
            this.playSound(800, 0.2, 'sine');
        } catch (e) {
            this.addLog('Failed to save game: ' + e.message, 'error');
            this.showNotification('❌ Save Failed');
        }
    }

    loadGame() {
        // Create file input for loading
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    this.state = data.state;
                    this.workers = data.workers;
                    this.unlockedTech = data.technologies || [];
                    this.market = data.market;
                    this.wave = data.wave;
                    this.gameLog = data.gameLog || []; // Load logs from save

                    // Clear current buildings and effects
                    this.buildings.forEach(b => {
                        if (b.userData.icon) this.scene.remove(b.userData.icon);
                        this.scene.remove(b);
                    });
                    this.buildings = [];
                    this.particles.forEach(p => this.scene.remove(p));
                    this.particles = [];
                    this.floatingTexts = [];
                    this.buildingAnimations.forEach(p => this.scene.remove(p));
                    this.buildingAnimations = [];

                    // Rebuild buildings from save data
                    if (data.buildings) {
                        data.buildings.forEach(buildData => {
                            const buildType = this.buildingTypes[buildData.type];
                            if (buildType) {
                                const geo = new THREE.BoxGeometry(1, buildType.height, 1);
                                const mat = new THREE.MeshLambertMaterial({ color: buildType.color });
                                const mesh = new THREE.Mesh(geo, mat);
                                mesh.position.set(buildData.pos.x, buildData.pos.y, buildData.pos.z);
                                mesh.castShadow = true;
                                mesh.receiveShadow = true;
                                mesh.userData = { type: buildData.type, level: buildData.level };
                                this.scene.add(mesh);
                                this.buildings.push(mesh);
                                // Add building icon
                                this.addBuildingIcon(mesh, buildData.type);
                            }
                        });
                    }

                    // Rebuild
                    this.applyTechEffects();
                    this.addLog('📂 Game loaded from file!', 'success');
                    this.addLog(`Resuming from Day ${data.state.day}...`, 'info');
                    this.updateUI();
                    this.updateResearchUI();
                    this.updateAchievements();

                    this.addLog('Game loaded from file!', 'success');
                    this.showNotification('📂 Game Loaded!');
                    this.playSound(800, 0.2, 'sine');
                } catch (e) {
                    this.addLog('Failed to load game: ' + e.message, 'error');
                    this.showNotification('❌ Load Failed');
                }
            };
            reader.readAsText(file);
        };
        input.click();
    }

    restart() {
        // Clear timer
        if (this.dayTimerId) {
            clearInterval(this.dayTimerId);
            this.dayTimerId = null;
        }

        this.isGameOver = false;

        // Clear log for fresh run
        this.gameLog = [];
        const logEl = document.getElementById('gameLog');
        if (logEl) logEl.innerHTML = '';

        // Clear cached resource trackers to avoid false drop logs on fresh start
        this.lastResources = null;
        this.loggedResources = null;

        // Reset timer state
        this.timeRemaining = this.dayLengthMs / this.timeSpeed;
        this.dayStartTime = Date.now();
        this.isPaused = false;
        this.timeSpeed = 1;

        // Re-enable all buttons and inputs and clear disabled styling
        document.querySelectorAll('button').forEach(btn => {
            btn.disabled = false;
            btn.style.opacity = '';
            btn.style.cursor = '';
        });
        document.querySelectorAll('input').forEach(inp => inp.disabled = false);

        // Reset time control button states
        ['btnSpeed1', 'btnSpeed2', 'btnSpeed4'].forEach(id => {
            const btn = document.getElementById(id);
            if (btn) {
                btn.style.opacity = '1';
                btn.style.border = '2px solid rgba(74, 158, 255, 0.5)';
                btn.style.boxShadow = 'none';
            }
        });
        const activeSpeedBtn = document.getElementById('btnSpeed1');
        if (activeSpeedBtn) {
            activeSpeedBtn.style.opacity = '1';
            activeSpeedBtn.style.border = '2px solid #4a9eff';
            activeSpeedBtn.style.boxShadow = '0 0 15px rgba(74, 158, 255, 0.6)';
        }
        const pauseBtn = document.getElementById('btnPause');
        if (pauseBtn) {
            pauseBtn.style.background = 'linear-gradient(135deg, rgba(42, 74, 122, 0.8) 0%, rgba(58, 90, 154, 0.8) 100%)';
            pauseBtn.textContent = '⏸️';
            pauseBtn.disabled = false;
            pauseBtn.style.opacity = '';
            pauseBtn.style.cursor = '';
        }
        const nextDayBtn = document.getElementById('btnNextDay');
        if (nextDayBtn) {
            nextDayBtn.disabled = false;
            nextDayBtn.style.opacity = '';
            nextDayBtn.style.cursor = '';
        }

        // Clear scene
        this.buildings.forEach(building => {
            if (building.userData.icon) {
                this.scene.remove(building.userData.icon);
            }
            this.scene.remove(building);
        });
        this.grid.forEach(tile => this.scene.remove(tile));
        this.buildings = [];
        this.grid = [];
        this.particles = [];
        this.floatingTexts = [];
        // Keep gameLog persistent across games
        this.buildingAnimations = [];

        // Reset achievements
        this.achievements.forEach(a => a.unlocked = false);

        // Reset state
        this.state = {
            day: 1,
            gold: 150,
            energy: 80,
            materials: 30,
            research: 0,
            population: 5,
            basePopulation: 5,
            freeWorkers: 3,
            storage: 0,
            maxStorage: 10,
            health: 100,
            goldPerDay: 0,
            energyPerDay: 0,
            materialsPerDay: 0,
            researchPerDay: 0,
            defense: 0,
            peakGold: 100,
            buildingsBuilt: 0,
            score: 0,
            combo: 1,
            comboTimer: 0,
            blessedDays: 0,
            season: 0,
            goldUsed: 0,
            energyUsed: 0,
            materialsUsed: 0,
            workersUsed: 0
        };
        // Ensure starting storage can hold initial resources (match first boot behavior)
        this.state.maxStorage = Math.max(this.state.maxStorage, this.state.energy + this.state.materials);
        this.state.storage = Math.min(this.state.energy + this.state.materials, this.state.maxStorage);
        this.state.baseStorage = this.state.maxStorage;

        // Reset workers
        this.workers = {
            miners: 1,
            farmers: 0,
            researchers: 0,
            builders: 1
        };

        // Reset wave
        this.wave = {
            current: 1,
            daysUntil: 15,
            strength: 30,
            warned: false
        };

        // Reset market
        this.market = {
            energyPrice: 2,
            materialsPrice: 3
        };

        // Reset weather
        if (this.weather && this.weather.particles) {
            this.weather.particles.forEach(p => this.scene.remove(p));
        }
        this.weather = { type: 'clear', particles: [] };

        this.spendContext = { gold: null, energy: null, materials: null, research: null };

        // Reset tech
        this.unlockedTech = [];

        // Reset powers
        this.powers.heal.cooldown = 0;
        this.powers.rush.cooldown = 0;
        this.powers.bless.cooldown = 0;

        this.eventTimer = 0;
        this.dangerLevel = 1;
        this.seed = Math.random();

        document.getElementById('gameOver').style.display = 'none';

        this.generateWorld();
        this.initTechnologies();
        this.generateQuest();
        this.initDailyGoal();
        this.addLog('🎮 New Game Started!', 'success');
        const seasonNames = ['🌱 Spring', '☀️ Summer', '🍂 Fall', '❄️ Winter'];
        this.addLog(`Welcome to Day 1 (${seasonNames[this.state.season]})`, 'info');
        this.updateUI();
        this.updateResearchUI();
        this.updateAchievements();

        // Restart the timer
        this.startDayTimer();
    }

    updateCamera() {
        const speed = 0.2;
        const rotateSpeed = 0.03;

        if (this.keys['w']) {
            this.camera.position.z -= speed;
        }
        if (this.keys['s']) {
            this.camera.position.z += speed;
        }
        if (this.keys['a']) {
            this.camera.position.x -= speed;
        }
        if (this.keys['d']) {
            this.camera.position.x += speed;
        }
        if (this.keys['q']) {
            const x = this.camera.position.x;
            const z = this.camera.position.z;
            this.camera.position.x = x * Math.cos(rotateSpeed) - z * Math.sin(rotateSpeed);
            this.camera.position.z = x * Math.sin(rotateSpeed) + z * Math.cos(rotateSpeed);
        }
        if (this.keys['e']) {
            const x = this.camera.position.x;
            const z = this.camera.position.z;
            this.camera.position.x = x * Math.cos(-rotateSpeed) - z * Math.sin(-rotateSpeed);
            this.camera.position.z = x * Math.sin(-rotateSpeed) + z * Math.cos(-rotateSpeed);
        }

        this.camera.lookAt(0, 0, 0);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // Update day/night cycle
        this.updateDayNightCycle();

        // Update particles with rotation
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            particle.position.x += particle.velocity.x;
            particle.position.y += particle.velocity.y;
            particle.position.z += particle.velocity.z;
            particle.velocity.y -= 0.01; // Gravity
            particle.life -= 0.02;
            particle.material.opacity = particle.life;
            particle.material.transparent = true;

            // Add rotation for visual effect
            if (particle.rotation) {
                particle.rotation.x += 0.05;
                particle.rotation.y += 0.05;
                particle.rotation.z += 0.05;
            }

            if (particle.life <= 0) {
                this.scene.remove(particle);
                this.particles.splice(i, 1);
            }
        }

        // Update weather effects
        if (this.weather) this.updateWeather();

        // Update camera shake
        if (this.cameraShake && this.cameraShake.active) {
            const shake = this.cameraShake.intensity;
            this.camera.position.x += (Math.random() - 0.5) * shake;
            this.camera.position.y += (Math.random() - 0.5) * shake;
            this.cameraShake.duration -= 0.016;
            if (this.cameraShake.duration <= 0) {
                this.cameraShake.active = false;
            }
        }

        // Update building production glow
        this.updateBuildingGlow();

        // Update building animations (smoke/particles)
        this.updateBuildingAnimations();

        // Update ambient particles for atmospheric effects
        this.createAmbientParticles();
        this.updateAmbientParticles();

        // Show combo multiplier on screen if active
        if (this.state.combo > 1) {
            // Trigger burst when combo is high
            if (this.state.combo > 2 && Math.random() > 0.96) {
                this.createComboBurst();
            }
            const comboText = `${this.state.combo}x COMBO`;
            const time = Date.now() * 0.001;
            const pulse = Math.sin(time * 4) * 0.5 + 0.5;
            let comboEl = document.getElementById('comboDisplay');
            if (!comboEl) {
                const div = document.createElement('div');
                div.id = 'comboDisplay';
                div.style.position = 'fixed';
                div.style.top = '120px';
                div.style.right = '20px';
                div.style.fontSize = '32px';
                div.style.fontWeight = 'bold';
                div.style.textShadow = '0 0 20px rgba(255, 215, 0, 0.8), 0 0 40px rgba(255, 100, 0, 0.6)';
                div.style.zIndex = '1000';
                div.style.pointerEvents = 'none';
                div.style.color = '#FFD700';
                document.body.appendChild(div);
                comboEl = div;
            }
            comboEl.textContent = comboText;
            comboEl.style.opacity = 0.7 + pulse * 0.3;
            comboEl.style.transform = `scale(${1 + pulse * 0.1})`;
        } else {
            const comboEl = document.getElementById('comboDisplay');
            if (comboEl) comboEl.remove();
        }

        // Update floating texts
        this.updateFloatingTexts();

        this.updateCamera();
        this.renderer.render(this.scene, this.camera);
    }
}

// Start the game
let game; // Global reference for building clicks
window.addEventListener('load', () => {
    game = new RoguelikeTycoon();
});
