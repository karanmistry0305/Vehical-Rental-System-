// ============================================
//   DRIVE - Vehicle Rental System
//   Main Application JavaScript
// ============================================

const App = {
  user: null,
  currentPage: 'home',
  vehicles: [],
  bookings: [],

  // ---- INIT ----
  async init() {
    await this.checkAuth();
    this.setupNavigation();
    this.setupEventListeners();
    this.loadPage(this.currentPage);
  },

  async checkAuth() {
    try {
      const res = await API.get('auth.php', { action: 'check' });
      if (res.logged_in) {
        this.user = { id: res.user_id, name: res.name, role: res.role };
        this.updateNavForUser();
      }
    } catch (e) {}
  },

  updateNavForUser() {
    const navUser = document.getElementById('navUser');
    const navAuth = document.getElementById('navAuth');
    const navAdmin = document.getElementById('navAdmin');

    if (this.user) {
      navUser.innerHTML = `
        <div class="nav-avatar">${this.user.name.charAt(0).toUpperCase()}</div>
        <span class="text-sm">${this.user.name.split(' ')[0]}</span>
        <button class="btn btn-sm btn-secondary" onclick="App.logout()">Logout</button>
      `;
      navUser.style.display = 'flex';
      navAuth.style.display = 'none';
      if (this.user.role === 'admin') {
        navAdmin.style.display = 'flex';
      }
    } else {
      navUser.style.display = 'none';
      navAuth.style.display = 'flex';
      navAdmin.style.display = 'none';
    }
  },

  // ---- NAVIGATION ----
  setupNavigation() {
    document.querySelectorAll('[data-page]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const page = el.dataset.page;
        this.loadPage(page);
      });
    });
  },

  loadPage(page) {
    // Check auth requirements
    const authRequired = ['my-bookings', 'book'];
    const adminRequired = ['admin'];

    if (authRequired.includes(page) && !this.user) {
      Toast.show('Please login to access this page', 'info');
      this.loadPage('login');
      return;
    }

    if (adminRequired.includes(page) && this.user?.role !== 'admin') {
      Toast.show('Admin access required', 'error');
      return;
    }

    this.currentPage = page;

    // Update active nav link
    document.querySelectorAll('[data-page]').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });

    // Show correct page
    document.querySelectorAll('.page').forEach(p => {
      p.classList.remove('active');
    });

    const pageEl = document.getElementById(`page-${page}`);
    if (pageEl) {
      pageEl.classList.add('active');
      window.scrollTo(0, 0);
    }

    // Load page data
    switch (page) {
      case 'home': this.renderHero(); break;
      case 'vehicles': this.loadVehicles(); break;
      case 'my-bookings': this.loadMyBookings(); break;
      case 'admin': this.loadAdmin(); break;
      case 'login': this.renderAuthPage('login'); break;
      case 'register': this.renderAuthPage('register'); break;
    }
  },

  setupEventListeners() {
    // Vehicle filter buttons
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('filter-btn')) {
        const group = e.target.closest('.filter-bar');
        group.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.filterVehicles();
      }
    });
  },

  // ---- HERO PAGE ----
  renderHero() {
    // Already static in HTML
  },

  // ---- VEHICLES PAGE ----
  async loadVehicles() {
    const container = document.getElementById('vehiclesGrid');
    container.innerHTML = '<div class="loading-overlay"><div class="spinner"></div>Loading vehicles...</div>';

    try {
      const res = await API.get('vehicles.php', { action: 'get_all', status: 'all' });
      this.vehicles = res.data || [];
      this.renderVehicles(this.vehicles);
    } catch (e) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><div class="empty-title">Failed to load vehicles</div></div>';
    }
  },

  renderVehicles(vehicles) {
    const container = document.getElementById('vehiclesGrid');

    if (vehicles.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="empty-icon">🚗</div>
          <div class="empty-title">No Vehicles Found</div>
          <div class="empty-desc">Try changing your filters</div>
        </div>`;
      return;
    }

    container.innerHTML = vehicles.map((v, i) => `
      <div class="vehicle-card" onclick="App.openVehicleModal(${v.id})" style="animation-delay:${i * 0.05}s">
        <div class="vehicle-img">
          ${this.getVehicleEmoji(v.type)}
          <div class="vehicle-img-overlay"></div>
          <div class="vehicle-badge badge-${v.status}">${v.status}</div>
        </div>
        <div class="vehicle-body">
          <div class="vehicle-type">${v.type}</div>
          <div class="vehicle-name">${v.name}</div>
          <div class="vehicle-brand">${v.brand} ${v.model} · ${v.year}</div>
          <div class="vehicle-specs">
            <span class="spec-pill">⛽ ${v.fuel_type}</span>
            <span class="spec-pill">👥 ${v.seats} seats</span>
            <span class="spec-pill">⚙️ ${v.transmission}</span>
          </div>
          <div class="vehicle-price">
            <span class="price-amount">₹${Number(v.price_per_day).toLocaleString()}</span>
            <span class="price-period">/day</span>
          </div>
          <button class="btn btn-primary w-full ${v.status !== 'available' ? 'disabled' : ''}"
            onclick="event.stopPropagation(); ${v.status === 'available' ? `App.openBookingModal(${v.id})` : ''}"
            ${v.status !== 'available' ? 'disabled style="opacity:0.5;cursor:not-allowed"' : ''}>
            ${v.status === 'available' ? '🔑 Book Now' : `🚫 ${v.status}`}
          </button>
        </div>
      </div>
    `).join('');
  },

  filterVehicles() {
    const typeBtn = document.querySelector('#page-vehicles .filter-bar:first-of-type .filter-btn.active');
    const statusBtn = document.querySelector('#page-vehicles .filter-bar:last-of-type .filter-btn.active');
    const search = document.getElementById('vehicleSearch')?.value?.toLowerCase() || '';

    const type = typeBtn?.dataset.filter || 'all';
    const status = statusBtn?.dataset.filter || 'all';

    const filtered = this.vehicles.filter(v => {
      const matchType = type === 'all' || v.type === type;
      const matchStatus = status === 'all' || v.status === status;
      const matchSearch = !search || v.name.toLowerCase().includes(search) ||
                          v.brand.toLowerCase().includes(search) || v.model.toLowerCase().includes(search);
      return matchType && matchStatus && matchSearch;
    });

    this.renderVehicles(filtered);
  },

  getVehicleEmoji(type) {
    const map = { car: '🚗', bike: '🏍️', truck: '🚛', suv: '🚙', van: '🚐' };
    return `<span style="font-size:64px;z-index:1;position:relative">${map[type] || '🚗'}</span>`;
  },

  // ---- VEHICLE MODAL ----
  async openVehicleModal(id) {
    const vehicle = this.vehicles.find(v => v.id == id);
    if (!vehicle) return;

    const modal = document.getElementById('vehicleModal');
    document.getElementById('vehicleModalContent').innerHTML = `
      <div style="text-align:center;font-size:80px;margin-bottom:16px">${this.getVehicleEmoji(vehicle.type)}</div>
      <div class="vehicle-type text-center" style="margin-bottom:4px">${vehicle.type}</div>
      <div class="vehicle-name" style="font-size:32px;text-align:center;margin-bottom:4px">${vehicle.name}</div>
      <div class="text-muted text-center mb-4">${vehicle.brand} ${vehicle.model} · ${vehicle.year}</div>

      <div class="vehicle-specs" style="justify-content:center;margin-bottom:20px">
        <span class="spec-pill">⛽ ${vehicle.fuel_type}</span>
        <span class="spec-pill">👥 ${vehicle.seats} seats</span>
        <span class="spec-pill">⚙️ ${vehicle.transmission}</span>
        <span class="status status-${vehicle.status}">${vehicle.status}</span>
      </div>

      ${vehicle.description ? `<p class="text-muted" style="text-align:center;margin-bottom:20px;font-size:14px">${vehicle.description}</p>` : ''}

      <div style="text-align:center;margin-bottom:24px">
        <span class="price-amount" style="font-size:36px">₹${Number(vehicle.price_per_day).toLocaleString()}</span>
        <span class="price-period"> / day</span>
      </div>
    `;

    const actionBtn = document.getElementById('vehicleModalAction');
    if (vehicle.status === 'available') {
      actionBtn.textContent = '🔑 Book This Vehicle';
      actionBtn.style.display = 'inline-flex';
      actionBtn.onclick = () => { this.closeModal('vehicleModal'); this.openBookingModal(id); };
    } else {
      actionBtn.style.display = 'none';
    }

    this.openModal('vehicleModal');
  },

  // ---- BOOKING MODAL ----
  openBookingModal(vehicleId) {
    if (!this.user) {
      Toast.show('Please login to book a vehicle', 'info');
      this.loadPage('login');
      return;
    }

    const vehicle = this.vehicles.find(v => v.id == vehicleId);
    if (!vehicle) return;

    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

    document.getElementById('bookingModalContent').innerHTML = `
      <div class="booking-vehicle-info" style="background:var(--bg3);border-radius:8px;padding:16px;margin-bottom:20px;display:flex;align-items:center;gap:16px">
        <span style="font-size:36px">${this.getVehicleEmoji(vehicle.type)}</span>
        <div>
          <div style="font-weight:600">${vehicle.name}</div>
          <div class="text-muted text-sm">${vehicle.brand} ${vehicle.model}</div>
          <div class="text-accent">₹${Number(vehicle.price_per_day).toLocaleString()}/day</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="form-group">
          <label>Pickup Date</label>
          <input type="date" id="pickupDate" min="${today}" value="${today}" onchange="App.calcTotal(${vehicle.price_per_day})">
        </div>
        <div class="form-group">
          <label>Return Date</label>
          <input type="date" id="returnDate" min="${tomorrow}" value="${tomorrow}" onchange="App.calcTotal(${vehicle.price_per_day})">
        </div>
      </div>

      <div class="form-group">
        <label>Pickup Location</label>
        <input type="text" id="pickupLocation" placeholder="Enter pickup address" required>
      </div>

      <div class="form-group">
        <label>Notes (Optional)</label>
        <textarea id="bookingNotes" placeholder="Any special requirements..."></textarea>
      </div>

      <div id="bookingTotal" style="background:var(--bg3);border-radius:8px;padding:16px;text-align:center">
        <div class="text-muted text-sm">Estimated Total</div>
        <div style="font-family:var(--font-display);font-size:32px;color:var(--accent);letter-spacing:2px" id="totalDisplay">
          ₹${Number(vehicle.price_per_day).toLocaleString()}
        </div>
        <div class="text-muted text-xs" id="daysDisplay">1 day</div>
      </div>
    `;

    document.getElementById('bookingSubmitBtn').onclick = () => this.submitBooking(vehicleId);
    this.openModal('bookingModal');
  },

  calcTotal(pricePerDay) {
    const pickup = document.getElementById('pickupDate')?.value;
    const ret = document.getElementById('returnDate')?.value;
    if (!pickup || !ret) return;

    const days = Math.ceil((new Date(ret) - new Date(pickup)) / 86400000);
    if (days <= 0) return;

    const total = days * pricePerDay;
    document.getElementById('totalDisplay').textContent = `₹${Number(total).toLocaleString()}`;
    document.getElementById('daysDisplay').textContent = `${days} day${days > 1 ? 's' : ''}`;
  },

  async submitBooking(vehicleId) {
    const pickup = document.getElementById('pickupDate')?.value;
    const ret = document.getElementById('returnDate')?.value;
    const location = document.getElementById('pickupLocation')?.value;
    const notes = document.getElementById('bookingNotes')?.value;
    const btn = document.getElementById('bookingSubmitBtn');

    if (!pickup || !ret || !location) {
      Toast.show('Please fill all required fields', 'error');
      return;
    }

    btn.textContent = 'Processing...';
    btn.disabled = true;

    try {
      const res = await API.post('bookings.php', {
        action: 'create',
        vehicle_id: vehicleId,
        pickup_date: pickup,
        return_date: ret,
        pickup_location: location,
        notes: notes
      });

      if (res.success) {
        this.closeModal('bookingModal');
        Toast.show(`✅ Booking confirmed! Total: ₹${Number(res.total_amount).toLocaleString()} for ${res.total_days} days`, 'success');
        this.loadVehicles(); // Refresh
      } else {
        Toast.show(res.message || 'Booking failed', 'error');
      }
    } catch (e) {
      Toast.show('Network error. Try again.', 'error');
    } finally {
      btn.textContent = '✅ Confirm Booking';
      btn.disabled = false;
    }
  },

  // ---- MY BOOKINGS ----
  async loadMyBookings() {
    const container = document.getElementById('myBookingsList');
    container.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';

    try {
      const res = await API.get('bookings.php', { action: 'get_user' });
      this.renderMyBookings(res.data || []);
    } catch (e) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><div class="empty-title">Failed to load</div></div>';
    }
  },

  renderMyBookings(bookings) {
    const container = document.getElementById('myBookingsList');

    if (bookings.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          <div class="empty-title">No Bookings Yet</div>
          <div class="empty-desc">Browse vehicles and make your first booking</div>
          <button class="btn btn-primary mt-4" onclick="App.loadPage('vehicles')">Browse Vehicles</button>
        </div>`;
      return;
    }

    container.innerHTML = bookings.map(b => `
      <div class="booking-card">
        <div class="booking-header">
          <div>
            <span class="booking-id">#BK${String(b.id).padStart(4,'0')}</span>
            <div style="font-weight:600;margin-top:4px">${b.vehicle_name} — ${b.brand}</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="status status-${b.status}">${b.status}</span>
            <span class="status status-${b.payment_status}">${b.payment_status}</span>
          </div>
        </div>
        <div class="booking-body">
          <div class="booking-info-grid">
            <div class="booking-info-item">
              <label>Pickup Date</label>
              <span>${this.formatDate(b.pickup_date)}</span>
            </div>
            <div class="booking-info-item">
              <label>Return Date</label>
              <span>${this.formatDate(b.return_date)}</span>
            </div>
            <div class="booking-info-item">
              <label>Duration</label>
              <span>${b.total_days} day${b.total_days > 1 ? 's' : ''}</span>
            </div>
            <div class="booking-info-item">
              <label>Total Amount</label>
              <span class="text-accent">₹${Number(b.total_amount).toLocaleString()}</span>
            </div>
          </div>
          <div style="font-size:13px;color:var(--text2);margin-bottom:12px">
            📍 ${b.pickup_location}
          </div>
          ${b.status === 'pending' || b.status === 'confirmed' ? `
            <button class="btn btn-danger btn-sm" onclick="App.cancelBooking(${b.id})">Cancel Booking</button>
          ` : ''}
        </div>
      </div>
    `).join('');
  },

  async cancelBooking(id) {
    if (!confirm('Are you sure you want to cancel this booking?')) return;

    try {
      const res = await API.post('bookings.php', { action: 'cancel', id });
      if (res.success) {
        Toast.show('Booking cancelled', 'success');
        this.loadMyBookings();
      } else {
        Toast.show(res.message, 'error');
      }
    } catch (e) {
      Toast.show('Failed to cancel', 'error');
    }
  },

  // ---- ADMIN PANEL ----
  async loadAdmin() {
    if (this.user?.role !== 'admin') return;
    this.loadAdminStats();
    this.switchAdminTab('bookings');
  },

  async loadAdminStats() {
    try {
      const res = await API.get('bookings.php', { action: 'stats' });
      const s = res.data;
      document.getElementById('statTotalVehicles').textContent = s.total_vehicles;
      document.getElementById('statAvailableVehicles').textContent = s.available_vehicles;
      document.getElementById('statTotalBookings').textContent = s.total_bookings;
      document.getElementById('statRevenue').textContent = '₹' + Number(s.total_revenue).toLocaleString();
      document.getElementById('statCustomers').textContent = s.total_customers;
      document.getElementById('statPending').textContent = s.pending_bookings;
    } catch (e) {}
  },

  switchAdminTab(tab) {
    document.querySelectorAll('#page-admin .tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('#page-admin .tab-panel').forEach(p => p.classList.remove('active'));

    document.querySelector(`[data-tab="${tab}"]`)?.classList.add('active');
    document.getElementById(`tab-${tab}`)?.classList.add('active');

    switch (tab) {
      case 'bookings': this.loadAdminBookings(); break;
      case 'vehicles': this.loadAdminVehicles(); break;
      case 'users': this.loadAdminUsers(); break;
    }
  },

  async loadAdminBookings() {
    const container = document.getElementById('adminBookingsTable');
    container.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';

    try {
      const res = await API.get('bookings.php', { action: 'get_all' });
      const bookings = res.data || [];

      if (bookings.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">📋</div><div class="empty-title">No Bookings</div></div>';
        return;
      }

      container.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th><th>Customer</th><th>Vehicle</th><th>Dates</th>
                <th>Amount</th><th>Status</th><th>Payment</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${bookings.map(b => `
                <tr>
                  <td><span style="font-family:var(--font-mono);font-size:11px">#BK${String(b.id).padStart(4,'0')}</span></td>
                  <td>
                    <div style="font-weight:500">${b.customer_name}</div>
                    <div class="text-xs text-muted">${b.phone}</div>
                  </td>
                  <td>
                    <div>${b.vehicle_name}</div>
                    <div class="text-xs text-muted">${b.type}</div>
                  </td>
                  <td>
                    <div class="text-sm">${this.formatDate(b.pickup_date)}</div>
                    <div class="text-xs text-muted">→ ${this.formatDate(b.return_date)}</div>
                  </td>
                  <td><span class="text-accent">₹${Number(b.total_amount).toLocaleString()}</span></td>
                  <td><span class="status status-${b.status}">${b.status}</span></td>
                  <td><span class="status status-${b.payment_status}">${b.payment_status}</span></td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                      ${b.status === 'pending' ? `<button class="btn btn-sm btn-success" onclick="App.updateBookingStatus(${b.id},'confirmed','paid')">Confirm</button>` : ''}
                      ${b.status === 'confirmed' ? `<button class="btn btn-sm btn-primary" onclick="App.updateBookingStatus(${b.id},'active','paid')">Activate</button>` : ''}
                      ${b.status === 'active' ? `<button class="btn btn-sm btn-secondary" onclick="App.updateBookingStatus(${b.id},'completed','paid')">Complete</button>` : ''}
                      ${['pending','confirmed'].includes(b.status) ? `<button class="btn btn-sm btn-danger" onclick="App.updateBookingStatus(${b.id},'cancelled','')">Cancel</button>` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } catch (e) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><div class="empty-title">Failed to load</div></div>';
    }
  },

  async updateBookingStatus(id, status, paymentStatus) {
    try {
      const res = await API.post('bookings.php', { action: 'update_status', id, status, payment_status: paymentStatus });
      if (res.success) {
        Toast.show('Status updated', 'success');
        this.loadAdminBookings();
        this.loadAdminStats();
      } else {
        Toast.show(res.message, 'error');
      }
    } catch (e) {
      Toast.show('Update failed', 'error');
    }
  },

  async loadAdminVehicles() {
    const container = document.getElementById('adminVehiclesTable');
    container.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';

    try {
      const res = await API.get('vehicles.php', { action: 'get_all', status: 'all' });
      const vehicles = res.data || [];

      if (vehicles.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">🚗</div><div class="empty-title">No Vehicles</div></div>';
        return;
      }

      container.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Vehicle</th><th>Type</th><th>Year</th><th>Price/Day</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${vehicles.map(v => `
                <tr>
                  <td>
                    <div style="display:flex;align-items:center;gap:10px">
                      <span style="font-size:24px">${v.type === 'car' ? '🚗' : v.type === 'bike' ? '🏍️' : v.type === 'truck' ? '🚛' : v.type === 'suv' ? '🚙' : '🚐'}</span>
                      <div>
                        <div style="font-weight:600">${v.name}</div>
                        <div class="text-xs text-muted">${v.brand} ${v.model}</div>
                      </div>
                    </div>
                  </td>
                  <td><span class="text-accent text-xs" style="text-transform:uppercase">${v.type}</span></td>
                  <td>${v.year}</td>
                  <td><span class="text-accent">₹${Number(v.price_per_day).toLocaleString()}</span></td>
                  <td><span class="status status-${v.status}">${v.status}</span></td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-sm btn-secondary" onclick="App.openEditVehicleModal(${v.id})">Edit</button>
                      <button class="btn btn-sm btn-danger" onclick="App.deleteVehicle(${v.id})">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } catch (e) {
      container.innerHTML = '<div class="empty-state">Failed to load</div>';
    }
  },

  async loadAdminUsers() {
    const container = document.getElementById('adminUsersTable');
    container.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';
    // Users list - simplified
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">👥</div><div class="empty-title">User management coming soon</div></div>';
  },

  openAddVehicleModal() {
    document.getElementById('vehicleFormTitle').textContent = 'ADD VEHICLE';
    document.getElementById('vehicleForm').reset();
    document.getElementById('vehicleFormId').value = '';
    this.openModal('vehicleFormModal');
  },

  openEditVehicleModal(id) {
    const vehicle = this.vehicles.find(v => v.id == id) || {};
    document.getElementById('vehicleFormTitle').textContent = 'EDIT VEHICLE';
    document.getElementById('vehicleFormId').value = id;
    document.getElementById('vfName').value = vehicle.name || '';
    document.getElementById('vfBrand').value = vehicle.brand || '';
    document.getElementById('vfModel').value = vehicle.model || '';
    document.getElementById('vfYear').value = vehicle.year || '';
    document.getElementById('vfPrice').value = vehicle.price_per_day || '';
    document.getElementById('vfType').value = vehicle.type || 'car';
    document.getElementById('vfFuel').value = vehicle.fuel_type || 'petrol';
    document.getElementById('vfSeats').value = vehicle.seats || 5;
    document.getElementById('vfTransmission').value = vehicle.transmission || 'manual';
    document.getElementById('vfStatus').value = vehicle.status || 'available';
    document.getElementById('vfDesc').value = vehicle.description || '';
    this.openModal('vehicleFormModal');
  },

  async submitVehicleForm() {
    const id = document.getElementById('vehicleFormId').value;
    const data = {
      action: id ? 'update' : 'add',
      id,
      name: document.getElementById('vfName').value,
      brand: document.getElementById('vfBrand').value,
      model: document.getElementById('vfModel').value,
      year: document.getElementById('vfYear').value,
      price_per_day: document.getElementById('vfPrice').value,
      type: document.getElementById('vfType').value,
      fuel_type: document.getElementById('vfFuel').value,
      seats: document.getElementById('vfSeats').value,
      transmission: document.getElementById('vfTransmission').value,
      status: document.getElementById('vfStatus').value,
      description: document.getElementById('vfDesc').value,
    };

    try {
      const res = await API.post('vehicles.php', data);
      if (res.success) {
        Toast.show(id ? 'Vehicle updated!' : 'Vehicle added!', 'success');
        this.closeModal('vehicleFormModal');
        this.loadAdminVehicles();
      } else {
        Toast.show(res.message, 'error');
      }
    } catch (e) {
      Toast.show('Failed to save vehicle', 'error');
    }
  },

  async deleteVehicle(id) {
    if (!confirm('Delete this vehicle? This cannot be undone.')) return;
    try {
      const res = await API.post('vehicles.php', { action: 'delete', id });
      if (res.success) {
        Toast.show('Vehicle deleted', 'success');
        this.loadAdminVehicles();
      } else {
        Toast.show(res.message, 'error');
      }
    } catch (e) {
      Toast.show('Delete failed', 'error');
    }
  },

  // ---- AUTH ----
  renderAuthPage(type) {
    // Auth pages are static HTML
  },

  async submitLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const btn = document.getElementById('loginBtn');

    if (!email || !password) {
      Toast.show('Please fill all fields', 'error');
      return;
    }

    btn.textContent = 'Signing in...';
    btn.disabled = true;

    try {
      const res = await API.post('auth.php', { action: 'login', email, password });
      if (res.success) {
        this.user = { id: res.id, name: res.name, role: res.role };
        this.updateNavForUser();
        Toast.show(`Welcome back, ${res.name.split(' ')[0]}! 👋`, 'success');
        this.loadPage(res.role === 'admin' ? 'admin' : 'vehicles');
      } else {
        Toast.show(res.message, 'error');
      }
    } catch (e) {
      Toast.show('Login failed. Try again.', 'error');
    } finally {
      btn.textContent = 'Sign In';
      btn.disabled = false;
    }
  },

  async submitRegister() {
    const full_name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const phone = document.getElementById('regPhone').value;
    const password = document.getElementById('regPassword').value;
    const btn = document.getElementById('registerBtn');

    if (!full_name || !email || !phone || !password) {
      Toast.show('Please fill all fields', 'error');
      return;
    }

    btn.textContent = 'Creating account...';
    btn.disabled = true;

    try {
      const res = await API.post('auth.php', { action: 'register', full_name, email, phone, password });
      if (res.success) {
        this.user = { name: res.name, role: res.role };
        this.updateNavForUser();
        Toast.show('Account created! Welcome! 🎉', 'success');
        this.loadPage('vehicles');
      } else {
        Toast.show(res.message, 'error');
      }
    } catch (e) {
      Toast.show('Registration failed. Try again.', 'error');
    } finally {
      btn.textContent = 'Create Account';
      btn.disabled = false;
    }
  },

  async logout() {
    await API.get('auth.php', { action: 'logout' });
    this.user = null;
    this.updateNavForUser();
    Toast.show('Logged out successfully', 'info');
    this.loadPage('home');
  },

  // ---- MODAL HELPERS ----
  openModal(id) {
    document.getElementById(id)?.classList.add('open');
    document.body.style.overflow = 'hidden';
  },

  closeModal(id) {
    document.getElementById(id)?.classList.remove('open');
    document.body.style.overflow = '';
  },

  // ---- HELPERS ----
  formatDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
};

// ---- API HELPER ----
const API = {
  base: 'php/',

  async get(endpoint, params = {}) {
    const qs = new URLSearchParams(params).toString();
    const url = `${this.base}${endpoint}${qs ? '?' + qs : ''}`;
    const res = await fetch(url);
    return await res.json();
  },

  async post(endpoint, data = {}) {
    const body = new FormData();
    Object.entries(data).forEach(([k, v]) => body.append(k, v));
    const res = await fetch(`${this.base}${endpoint}`, { method: 'POST', body });
    return await res.json();
  }
};

// ---- TOAST HELPER ----
const Toast = {
  show(msg, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span> ${msg}`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(20px)'; toast.style.transition = '0.3s'; setTimeout(() => toast.remove(), 300); }, 3500);
  }
};

// ---- START ----
document.addEventListener('DOMContentLoaded', () => App.init());
