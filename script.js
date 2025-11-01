// Advanced Interactive Mapping Application - REHAN Maps
class MappingApplication {
    constructor() {
        this.map = null;
        this.currentMarker = null;
        this.markers = [];
        this.savedLocations = [];
        this.currentMapView = 'street';
        this.isControlsCollapsed = false;
        this.searchResults = [];
        this.isLocationModalOpen = false;
        
        // Map layer definitions
        this.mapLayers = {
            street: {
                url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
                attribution: '© OpenStreetMap contributors',
                name: 'Street Map'
            },
            satellite: {
                url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
                attribution: '© Esri, Maxar, GeoEye, Earthstar Geographics',
                name: 'Satellite View'
            },
            terrain: {
                url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
                attribution: '© OpenTopoMap contributors',
                name: 'Terrain Map'
            },
            dark: {
                url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
                attribution: '© CartoDB, © OpenStreetMap contributors',
                name: 'Dark Theme'
            }
        };
        
        this.init();
    }

    init() {
        this.initializeElements();
        this.initializeMap();
        this.setupEventListeners();
        this.initTheme();
        this.loadSavedLocations();
        this.setupGeolocation();
        this.hideLoading();
        this.initAnimations();
    }

    initializeElements() {
        // Navigation elements
        this.locationSearch = document.getElementById('locationSearch');
        this.searchBtn = document.getElementById('searchBtn');
        this.locationBtn = document.getElementById('locationBtn');
        this.themeToggle = document.getElementById('themeToggle');
        this.fullscreenBtn = document.getElementById('fullscreenBtn');
        this.themeIcon = document.getElementById('themeIcon');
        
        // Control elements
        this.controlsSidebar = document.getElementById('controlsSidebar');
        this.controlsToggle = document.getElementById('controlsToggle');
        this.viewButtons = document.querySelectorAll('.view-btn');
        this.layerCheckboxes = document.querySelectorAll('.layer-controls input[type="checkbox"]');
        
        // Map elements
        this.mapContainer = document.getElementById('map');
        this.zoomIn = document.getElementById('zoomIn');
        this.zoomOut = document.getElementById('zoomOut');
        this.mapInfoPanel = document.getElementById('mapInfoPanel');
        this.locationInfo = document.getElementById('locationInfo');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        
        // Stats elements
        this.zoomLevel = document.getElementById('zoomLevel');
        this.coordinates = document.getElementById('coordinates');
        this.mapScale = document.getElementById('mapScale');
        
        // Action buttons
        this.measureBtn = document.getElementById('measureBtn');
        this.shareLocationBtn = document.getElementById('shareLocationBtn');
        this.saveLocationBtn = document.getElementById('saveLocationBtn');
        this.exportMapBtn = document.getElementById('exportMapBtn');
        
        // Modal elements
        this.locationModal = document.getElementById('locationModal');
        this.modalClose = document.getElementById('modalClose');
        
        // Search results
        this.searchResults = document.getElementById('searchResults');
        this.closeSearch = document.getElementById('closeSearch');
        this.resultsList = document.getElementById('resultsList');
        
        // Toast elements
        this.toast = document.getElementById('toast');
        this.toastIcon = document.getElementById('toastIcon');
        this.toastMessage = document.getElementById('toastMessage');
        
        // Saved locations
        this.savedLocationsContainer = document.getElementById('savedLocations');
    }

    initializeMap() {
        // Initialize map centered on world view
        this.map = L.map('map', {
            center: [20, 0], // World center
            zoom: 2,
            zoomControl: false, // We'll use custom controls
            attributionControl: true,
            worldCopyJump: true
        });

        // Add initial layer (street map)
        this.currentLayer = L.tileLayer(this.mapLayers.street.url, {
            attribution: this.mapLayers.street.attribution,
            maxZoom: 19
        }).addTo(this.map);

        // Set up map event listeners
        this.setupMapEvents();
        
        // Initialize custom controls
        this.initializeCustomControls();
    }

    setupMapEvents() {
        // Map click event
        this.map.on('click', (e) => {
            this.handleMapClick(e.latlng);
        });

        // Map move events
        this.map.on('moveend zoomend', () => {
            this.updateMapStats();
        });

        // Map load event
        this.map.on('load', () => {
            this.updateMapStats();
        });
    }

    initializeCustomControls() {
        // Custom zoom controls are handled via DOM buttons
        // Other controls like scale, etc. can be added here
        
        // Add scale control
        L.control.scale({
            imperial: true,
            metric: true,
            position: 'bottomright'
        }).addTo(this.map);
    }

    setupEventListeners() {
        // Search functionality
        this.searchBtn.addEventListener('click', () => this.performSearch());
        this.locationSearch.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.performSearch();
        });
        this.closeSearch.addEventListener('click', () => this.hideSearchResults());

        // Location services
        this.locationBtn.addEventListener('click', () => this.getCurrentLocation());
        
        // Theme toggle
        this.themeToggle.addEventListener('click', () => this.toggleTheme());
        
        // Fullscreen toggle
        this.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
        
        // Controls toggle
        this.controlsToggle.addEventListener('click', () => this.toggleControls());
        
        // Map view buttons
        this.viewButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchMapView(e.target.closest('.view-btn').dataset.view);
            });
        });
        
        // Custom zoom controls
        this.zoomIn.addEventListener('click', () => this.map.zoomIn());
        this.zoomOut.addEventListener('click', () => this.map.zoomOut());
        
        // Layer toggles
        this.layerCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.toggleLayer(e.target.id, e.target.checked);
            });
        });
        
        // Action buttons
        this.measureBtn.addEventListener('click', () => this.toggleMeasureTool());
        this.shareLocationBtn.addEventListener('click', () => this.shareCurrentLocation());
        this.saveLocationBtn.addEventListener('click', () => this.saveCurrentLocation());
        this.exportMapBtn.addEventListener('click', () => this.exportMap());
        
        // Modal controls
        this.modalClose.addEventListener('click', () => this.closeLocationModal());
        this.locationModal.addEventListener('click', (e) => {
            if (e.target === this.locationModal) this.closeLocationModal();
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
        
        // Auto-save
        setInterval(() => this.saveSavedLocations(), 30000);
    }

    // Map interaction methods
    handleMapClick(latlng) {
        this.showLocationInfo(latlng);
        this.reverseGeocode(latlng);
    }

    showLocationInfo(latlng) {
        // Clear existing marker
        if (this.currentMarker) {
            this.map.removeLayer(this.currentMarker);
        }
        
        // Add new marker
        this.currentMarker = L.marker([latlng.lat, latlng.lng], {
            icon: this.createCustomIcon('📍', '#dc2626')
        }).addTo(this.map);
        
        // Show info panel
        this.mapInfoPanel.classList.add('visible');
        this.locationInfo.innerHTML = `
            <h4>Selected Location</h4>
            <p><strong>Coordinates:</strong> ${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)}</p>
            <p>Loading address information...</p>
            <button onclick="mappingApp.showLocationModal(${latlng.lat}, ${latlng.lng})" class="action-btn primary" style="margin-top: 0.5rem;">
                <span>📍</span>
                <span>View Details</span>
            </button>
        `;
    }

    async reverseGeocode(latlng) {
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latlng.lat}&lon=${latlng.lng}&zoom=18&addressdetails=1`
            );
            const data = await response.json();
            
            if (data && data.display_name) {
                const address = this.formatAddress(data);
                this.locationInfo.innerHTML = `
                    <h4>${address.name || 'Selected Location'}</h4>
                    <p><strong>Address:</strong> ${address.full}</p>
                    <p><strong>Coordinates:</strong> ${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)}</p>
                    <button onclick="mappingApp.showLocationModal(${latlng.lat}, ${latlng.lng})" class="action-btn primary" style="margin-top: 0.5rem;">
                        <span>📍</span>
                        <span>View Details</span>
                    </button>
                `;
            }
        } catch (error) {
            console.error('Reverse geocoding failed:', error);
        }
    }

    formatAddress(data) {
        const address = data.address || {};
        const components = [];
        
        // Build address components
        if (address.house_number) components.push(address.house_number);
        if (address.road) components.push(address.road);
        if (address.neighbourhood) components.push(address.neighbourhood);
        if (address.city || address.town || address.village) {
            components.push(address.city || address.town || address.village);
        }
        if (address.country) components.push(address.country);
        
        return {
            name: address.amenity || address.shop || address.building || 
                  address.leisure || address.tourism || 'Location',
            full: components.join(', ') || data.display_name,
            country: address.country || 'Unknown',
            region: address.state || address.province || address.region || 'Unknown'
        };
    }

    // Search functionality
    async performSearch() {
        const query = this.locationSearch.value.trim();
        if (!query) return;
        
        this.showToast('Searching...', 'info');
        
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`
            );
            const results = await response.json();
            
            if (results && results.length > 0) {
                this.displaySearchResults(results);
                this.showToast(`Found ${results.length} results`, 'success');
            } else {
                this.showToast('No results found', 'error');
            }
        } catch (error) {
            console.error('Search failed:', error);
            this.showToast('Search failed', 'error');
        }
    }

    displaySearchResults(results) {
        this.resultsList.innerHTML = results.map((result, index) => `
            <div class="result-item" onclick="mappingApp.selectSearchResult(${index})">
                <div class="result-name">${result.display_name.split(',')[0]}</div>
                <div class="result-address">${result.display_name}</div>
            </div>
        `).join('');
        
        this.searchResultsData = results;
        this.searchResults.classList.add('visible');
        this.searchResults.style.display = 'block';
    }

    selectSearchResult(index) {
        const result = this.searchResultsData[index];
        if (result) {
            const lat = parseFloat(result.lat);
            const lng = parseFloat(result.lon);
            
            this.map.setView([lat, lng], 15);
            this.showLocationInfo({ lat, lng });
            this.hideSearchResults();
            
            // Clear search input
            this.locationSearch.value = '';
        }
    }

    hideSearchResults() {
        this.searchResults.classList.remove('visible');
        setTimeout(() => {
            this.searchResults.style.display = 'none';
        }, 300);
    }

    // Map view switching
    switchMapView(view) {
        if (this.mapLayers[view]) {
            // Remove current layer
            if (this.currentLayer) {
                this.map.removeLayer(this.currentLayer);
            }
            
            // Add new layer
            this.currentLayer = L.tileLayer(this.mapLayers[view].url, {
                attribution: this.mapLayers[view].attribution,
                maxZoom: 19
            }).addTo(this.map);
            
            this.currentMapView = view;
            
            // Update active button
            this.viewButtons.forEach(btn => {
                btn.classList.toggle('active', btn.dataset.view === view);
            });
            
            this.showToast(`Switched to ${this.mapLayers[view].name}`, 'success');
        }
    }

    // Geolocation
    setupGeolocation() {
        if (!navigator.geolocation) {
            this.locationBtn.disabled = true;
            this.locationBtn.title = 'Geolocation not supported';
        }
    }

    getCurrentLocation() {
        if (!navigator.geolocation) {
            this.showToast('Geolocation not supported', 'error');
            return;
        }
        
        this.showToast('Getting your location...', 'info');
        
        const options = {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
        };
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                
                this.map.setView([lat, lng], 15);
                this.showLocationInfo({ lat, lng });
                this.showToast('Location found!', 'success');
                
                // Add special marker for user location
                if (this.currentMarker) {
                    this.map.removeLayer(this.currentMarker);
                }
                
                this.currentMarker = L.marker([lat, lng], {
                    icon: this.createCustomIcon('📍', '#059669')
                }).addTo(this.map);
            },
            (error) => {
                let message = 'Location access denied';
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        message = 'Location access denied by user';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        message = 'Location information unavailable';
                        break;
                    case error.TIMEOUT:
                        message = 'Location request timed out';
                        break;
                }
                this.showToast(message, 'error');
            },
            options
        );
    }

    // Custom marker creation
    createCustomIcon(emoji, color) {
        return L.divIcon({
            className: 'custom-marker',
            html: `<div style="
                background: ${color};
                color: white;
                border-radius: 50%;
                width: 32px;
                height: 32px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 16px;
                border: 3px solid white;
                box-shadow: 0 2px 10px rgba(0,0,0,0.3);
            ">${emoji}</div>`,
            iconSize: [32, 32],
            iconAnchor: [16, 16]
        });
    }

    // Layer management
    toggleLayer(layerId, enabled) {
        switch (layerId) {
            case 'markersLayer':
                this.toggleMarkersVisibility(enabled);
                break;
            case 'trafficLayer':
                this.showToast('Traffic layer coming soon', 'info');
                break;
            case 'weatherLayer':
                this.showToast('Weather layer coming soon', 'info');
                break;
            case 'boundariesLayer':
                this.showToast('Boundaries layer coming soon', 'info');
                break;
        }
    }

    toggleMarkersVisibility(visible) {
        this.markers.forEach(marker => {
            if (visible) {
                marker.addTo(this.map);
            } else {
                this.map.removeLayer(marker);
            }
        });
        
        if (this.currentMarker) {
            if (visible) {
                this.currentMarker.addTo(this.map);
            } else {
                this.map.removeLayer(this.currentMarker);
            }
        }
    }

    // Location management
    saveCurrentLocation() {
        if (!this.currentMarker) {
            this.showToast('No location selected', 'error');
            return;
        }
        
        const latlng = this.currentMarker.getLatLng();
        const locationName = prompt('Enter a name for this location:') || `Location ${this.savedLocations.length + 1}`;
        
        const savedLocation = {
            id: Date.now(),
            name: locationName,
            lat: latlng.lat,
            lng: latlng.lng,
            timestamp: new Date().toISOString()
        };
        
        this.savedLocations.push(savedLocation);
        this.renderSavedLocations();
        this.saveSavedLocations();
        this.showToast(`Location "${locationName}" saved!`, 'success');
    }

    renderSavedLocations() {
        if (this.savedLocations.length === 0) {
            this.savedLocationsContainer.innerHTML = `
                <div class="no-saved-locations">
                    <p>No saved locations yet</p>
                    <small>Click "Save Location" to bookmark places</small>
                </div>
            `;
            return;
        }
        
        this.savedLocationsContainer.innerHTML = this.savedLocations.map(location => `
            <div class="saved-location-item" onclick="mappingApp.goToSavedLocation(${location.id})">
                <div class="saved-location-name">${this.escapeHtml(location.name)}</div>
                <div class="saved-location-coords">${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}</div>
            </div>
        `).join('');
    }

    goToSavedLocation(locationId) {
        const location = this.savedLocations.find(loc => loc.id === locationId);
        if (location) {
            this.map.setView([location.lat, location.lng], 15);
            this.showLocationInfo({ lat: location.lat, lng: location.lng });
            this.showToast(`Navigated to ${location.name}`, 'success');
        }
    }

    shareCurrentLocation() {
        if (!this.currentMarker) {
            this.showToast('No location selected', 'error');
            return;
        }
        
        const latlng = this.currentMarker.getLatLng();
        const url = `${window.location.origin}${window.location.pathname}?lat=${latlng.lat}&lng=${latlng.lng}&zoom=${this.map.getZoom()}`;
        
        if (navigator.share) {
            navigator.share({
                title: 'REHAN Maps Location',
                text: `Check out this location: ${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)}`,
                url: url
            }).then(() => {
                this.showToast('Location shared!', 'success');
            }).catch(() => {
                this.copyToClipboard(url);
            });
        } else {
            this.copyToClipboard(url);
        }
    }

    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            this.showToast('Location URL copied to clipboard!', 'success');
        }).catch(() => {
            this.showToast('Failed to copy URL', 'error');
        });
    }

    // UI Controls
    toggleControls() {
        this.isControlsCollapsed = !this.isControlsCollapsed;
        this.controlsSidebar.classList.toggle('collapsed', this.isControlsCollapsed);
        
        if (this.isControlsCollapsed) {
            this.controlsToggle.textContent = '📋';
            this.controlsToggle.title = 'Show Controls';
        } else {
            this.controlsToggle.textContent = '⚙️';
            this.controlsToggle.title = 'Hide Controls';
        }
    }

    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().then(() => {
                this.fullscreenBtn.innerHTML = '<span>⛶</span>';
                this.showToast('Entered fullscreen mode', 'info');
            }).catch(() => {
                this.showToast('Fullscreen not supported', 'error');
            });
        } else {
            document.exitFullscreen().then(() => {
                this.fullscreenBtn.innerHTML = '<span>⛶</span>';
                this.showToast('Exited fullscreen mode', 'info');
            });
        }
    }

    // Map statistics
    updateMapStats() {
        const zoom = this.map.getZoom();
        const center = this.map.getCenter();
        const bounds = this.map.getBounds();
        const distance = bounds.getNorthEast().distanceTo(bounds.getSouthWest());
        const scale = Math.round(distance * 1000 / this.map.getSize().x);
        
        this.zoomLevel.textContent = zoom;
        this.coordinates.textContent = `${center.lat.toFixed(4)}°, ${center.lng.toFixed(4)}°`;
        this.mapScale.textContent = `1:${scale.toLocaleString()}`;
    }

    // Location modal
    showLocationModal(lat, lng) {
        this.isLocationModalOpen = true;
        
        // Populate modal with location data
        document.getElementById('modalLocationTitle').textContent = 'Location Details';
        document.getElementById('modalCoordinates').textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        
        // Show modal
        this.locationModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        
        // Load detailed location information
        this.loadLocationDetails(lat, lng);
    }

    async loadLocationDetails(lat, lng) {
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
            );
            const data = await response.json();
            
            if (data) {
                const address = this.formatAddress(data);
                document.getElementById('modalAddress').textContent = address.full;
                document.getElementById('modalCountry').textContent = address.country;
                document.getElementById('modalRegion').textContent = address.region;
                document.getElementById('modalTimezone').textContent = 'UTC+0'; // Simplified
                document.getElementById('modalElevation').textContent = 'N/A'; // Would need elevation API
            }
        } catch (error) {
            console.error('Failed to load location details:', error);
        }
    }

    closeLocationModal() {
        this.locationModal.classList.remove('active');
        document.body.style.overflow = '';
        this.isLocationModalOpen = false;
    }

    // Theme management
    initTheme() {
        const savedTheme = localStorage.getItem('maps-theme') || 'light';
        this.setTheme(savedTheme);

        // System theme preference detection
        if (window.matchMedia) {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            mediaQuery.addEventListener('change', (e) => {
                if (!localStorage.getItem('maps-theme')) {
                    this.setTheme(e.matches ? 'dark' : 'light');
                }
            });
        }
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        this.setTheme(newTheme);
    }

    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('maps-theme', theme);
        
        this.themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
        
        // Smooth theme transition
        document.body.style.transition = 'all 0.3s ease';
        setTimeout(() => {
            document.body.style.transition = '';
        }, 300);
    }

    // Utility functions
    showLoading() {
        this.loadingOverlay.classList.remove('hidden');
    }

    hideLoading() {
        setTimeout(() => {
            this.loadingOverlay.classList.add('hidden');
        }, 1000);
    }

    showToast(message, type = 'info') {
        this.toastMessage.textContent = message;
        
        switch (type) {
            case 'success':
                this.toastIcon.textContent = '✅';
                break;
            case 'error':
                this.toastIcon.textContent = '❌';
                break;
            case 'warning':
                this.toastIcon.textContent = '⚠️';
                break;
            default:
                this.toastIcon.textContent = 'ℹ️';
        }
        
        this.toast.classList.add('show');
        
        setTimeout(() => {
            this.toast.classList.remove('show');
        }, 3000);
    }

    // Storage management
    saveSavedLocations() {
        try {
            localStorage.setItem('maps-saved-locations', JSON.stringify(this.savedLocations));
        } catch (error) {
            console.error('Failed to save locations:', error);
        }
    }

    loadSavedLocations() {
        try {
            const saved = localStorage.getItem('maps-saved-locations');
            if (saved) {
                this.savedLocations = JSON.parse(saved);
                this.renderSavedLocations();
            }
        } catch (error) {
            console.error('Failed to load saved locations:', error);
        }
    }

    // Advanced features
    toggleMeasureTool() {
        if (!this.measureTool) {
            this.measureTool = {
                enabled: false,
                markers: [],
                lines: [],
                totalDistance: 0
            };
        }
        
        this.measureTool.enabled = !this.measureTool.enabled;
        
        if (this.measureTool.enabled) {
            this.map.on('click', this.handleMeasureClick.bind(this));
            this.showToast('Measure tool activated. Click on map to measure distance.', 'info');
            this.measureBtn.innerHTML = '<span>📏</span><span>Stop Measuring</span>';
        } else {
            this.map.off('click', this.handleMeasureClick.bind(this));
            this.clearMeasurements();
            this.showToast('Measure tool deactivated.', 'info');
            this.measureBtn.innerHTML = '<span>📏</span><span>Measure Distance</span>';
        }
    }

    handleMeasureClick(e) {
        if (!this.measureTool.enabled) return;
        
        const latlng = e.latlng;
        
        // Add marker
        const marker = L.marker([latlng.lat, latlng.lng], {
            icon: this.createCustomIcon('📍', '#2563eb')
        }).addTo(this.map);
        
        this.measureTool.markers.push(marker);
        
        // Draw line if we have previous points
        if (this.measureTool.markers.length > 1) {
            const prevMarker = this.measureTool.markers[this.measureTool.markers.length - 2];
            const line = L.polyline([prevMarker.getLatLng(), latlng], {
                color: '#2563eb',
                weight: 3,
                opacity: 0.8
            }).addTo(this.map);
            
            this.measureTool.lines.push(line);
            
            // Calculate distance
            const distance = prevMarker.getLatLng().distanceTo(latlng);
            this.measureTool.totalDistance += distance;
            
            // Show distance popup
            const distanceKm = (distance / 1000).toFixed(2);
            const totalKm = (this.measureTool.totalDistance / 1000).toFixed(2);
            
            marker.bindPopup(`
                <div style="text-align: center;">
                    <strong>Segment Distance:</strong> ${distanceKm} km<br>
                    <strong>Total Distance:</strong> ${totalKm} km<br>
                    <button onclick="mappingApp.clearMeasurements()" style="margin-top: 0.5rem; padding: 0.25rem 0.5rem; background: #dc2626; color: white; border: none; border-radius: 4px; cursor: pointer;">Clear All</button>
                </div>
            `).openPopup();
        } else {
            marker.bindPopup('Start point for measurement').openPopup();
        }
    }

    clearMeasurements() {
        this.measureTool.markers.forEach(marker => this.map.removeLayer(marker));
        this.measureTool.lines.forEach(line => this.map.removeLayer(line));
        this.measureTool.markers = [];
        this.measureTool.lines = [];
        this.measureTool.totalDistance = 0;
    }

    exportMap() {
        // Enhanced map export functionality
        const mapContainer = this.mapContainer;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        canvas.width = mapContainer.offsetWidth;
        canvas.height = mapContainer.offsetHeight;
        
        // Create a simple export (in a real app, you'd use html2canvas or similar)
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#667eea';
        ctx.font = '24px Inter';
        ctx.textAlign = 'center';
        ctx.fillText('REHAN Maps Export', canvas.width / 2, canvas.height / 2);
        
        // Download the canvas as image
        const link = document.createElement('a');
        link.download = `rehan-maps-export-${new Date().toISOString().split('T')[0]}.png`;
        link.href = canvas.toDataURL();
        link.click();
        
        this.showToast('Map exported successfully!', 'success');
    }

    // Keyboard shortcuts
    handleKeyboardShortcuts(e) {
        if (this.isLocationModalOpen) return; // Don't handle shortcuts when modal is open
        
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case 'k':
                    e.preventDefault();
                    this.locationSearch.focus();
                    break;
                case 'd':
                    e.preventDefault();
                    this.toggleTheme();
                    break;
                case 'l':
                    e.preventDefault();
                    this.getCurrentLocation();
                    break;
                case 'f':
                    e.preventDefault();
                    this.toggleFullscreen();
                    break;
                case 's':
                    e.preventDefault();
                    this.saveCurrentLocation();
                    break;
            }
        }

        if (e.key === 'Escape') {
            this.closeLocationModal();
            this.hideSearchResults();
        }

        // Map navigation
        if (!this.locationSearch.matches(':focus')) {
            switch (e.key) {
                case '=':
                case '+':
                    this.map.zoomIn();
                    break;
                case '-':
                    this.map.zoomOut();
                    break;
            }
        }
    }

    // Animations
    initAnimations() {
        // Intersection Observer for scroll animations
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }
            });
        }, observerOptions);

        // Observe control sections for animation
        document.querySelectorAll('.control-section').forEach((el, index) => {
            el.style.opacity = '0';
            el.style.transform = 'translateY(20px)';
            el.style.transition = `opacity 0.6s ease ${index * 0.1}s, transform 0.6s ease ${index * 0.1}s`;
            observer.observe(el);
        });
    }

    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }
}

// Initialize the application
let mappingApp;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        mappingApp = new MappingApplication();
    });
} else {
    mappingApp = new MappingApplication();
}

// Global functions for HTML onclick handlers
function goToSavedLocation(id) {
    mappingApp.goToSavedLocation(id);
}

function selectSearchResult(index) {
    mappingApp.selectSearchResult(index);
}

function showLocationModal(lat, lng) {
    mappingApp.showLocationModal(lat, lng);
}

// Error handling
window.addEventListener('error', (e) => {
    console.error('Mapping App Error:', e.error);
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Unhandled Promise Rejection:', e.reason);
});

// Handle URL parameters for shared locations
window.addEventListener('load', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const lat = urlParams.get('lat');
    const lng = urlParams.get('lng');
    const zoom = urlParams.get('zoom');
    
    if (lat && lng) {
        setTimeout(() => {
            mappingApp.map.setView([parseFloat(lat), parseFloat(lng)], parseInt(zoom) || 15);
            mappingApp.showLocationInfo({ lat: parseFloat(lat), lng: parseFloat(lng) });
        }, 1500);
    }
});
