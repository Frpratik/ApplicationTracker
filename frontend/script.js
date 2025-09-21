const state = {
    apiBase: 'http://localhost:8000',
    applications: [],
    resumes: [],
    currentTab: 'dashboard',
    editingApplication: null,
    editingResume: null,
    charts: {},
    theme: localStorage.getItem('theme') || 'light'
};

// Initialize application
function init() {
    applyTheme();
    setupEventListeners();
    loadApplications();
    loadResumes();
    showTab('dashboard');
}

// Apply theme
function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
}

// Toggle theme
function toggleTheme() {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', state.theme);
    applyTheme();
}

// Event listeners
function setupEventListeners() {
    // Theme toggle
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    // Tab navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            const tab = e.currentTarget.dataset.tab;
            showTab(tab);
        });
    });

    // Modal controls - Updated for separate modals
    document.getElementById('addApplicationBtn').addEventListener('click', () => openApplicationModal());
    document.getElementById('addResumeBtn').addEventListener('click', () => openResumeModal());
    
    // Close modal buttons
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => closeAllModals());
    });

    // Form submissions
    document.getElementById('applicationForm').addEventListener('submit', (e) => {
        e.preventDefault();
        handleApplicationSubmit();
    });
    document.getElementById('resumeForm').addEventListener('submit', (e) => handleResumeSubmit(e));

    // Search and filter
    document.getElementById('searchInput').addEventListener('input', () => renderApplications());
    document.getElementById('statusFilter').addEventListener('change', () => renderApplications());

    // Close modal on overlay click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                closeAllModals();
            }
        });
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAllModals();
        }
        if (e.ctrlKey && e.key === 'n') {
            e.preventDefault();
            openApplicationModal();
        }
    });
}

// Tab navigation
function showTab(tabName) {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.tab === tabName) {
            item.classList.add('active');
        }
    });

    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    const activeTab = document.getElementById(tabName);
    if (activeTab) {
        activeTab.classList.add('active');
        state.currentTab = tabName;
    }

    if (tabName === 'analytics') {
        initCharts();
    } else if (tabName === 'resumes') {
        renderResumes();
    } else if (tabName === 'applications') {
        renderApplications();
    }
}

// Data fetching
async function loadApplications() {
    showLoading(true);
    try {
        const response = await fetch(`${state.apiBase}/applications`);
        if (!response.ok) throw new Error('Failed to load applications');

        state.applications = await response.json();
        renderApplications();
        updateStats();
        renderRecentApplications();
        showToast('Applications loaded successfully', 'success');
    } catch (error) {
        console.error('Error loading applications:', error);
        showToast('Failed to load applications', 'error');
    } finally {
        showLoading(false);
    }
}

async function loadResumes() {
    showLoading(true);
    try {
        const response = await fetch(`${state.apiBase}/resumes`);
        if (!response.ok) throw new Error('Failed to load resumes');

        state.resumes = await response.json();
        renderResumes();
        populateResumeDropdown();
        showToast('Resumes loaded successfully', 'success');
    } catch (error) {
        console.error('Error loading resumes:', error);
        showToast('Failed to load resumes', 'error');
    } finally {
        showLoading(false);
    }
}

async function createApplication(data) {
    showLoading(true);
    try {
        console.log('Creating application with:', data);

        const response = await fetch(`${state.apiBase}/applications`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const errorData = await response.json();
            const errorMessage = errorData.detail 
                ? Array.isArray(errorData.detail) 
                    ? errorData.detail.map(err => `${err.loc.join('.')}: ${err.msg}`).join('; ')
                    : errorData.detail
                : 'Failed to create application';
            throw new Error(errorMessage);
        }

        const newApplication = await response.json();
        state.applications.unshift(newApplication);
        renderApplications();
        updateStats();
        renderRecentApplications();
        showToast('Application created successfully', 'success');
        closeAllModals();
    } catch (error) {
        console.error('Error creating application:', error);
        showToast(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

async function updateApplication(id, data) {
    showLoading(true);
    try {
        console.log('Updating application:', { id, ...data });

        const response = await fetch(`${state.apiBase}/applications/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const errorData = await response.json();
            const errorMessage = errorData.detail 
                ? Array.isArray(errorData.detail) 
                    ? errorData.detail.map(err => `${err.loc.join('.')}: ${err.msg}`).join('; ')
                    : errorData.detail
                : 'Failed to update application';
            throw new Error(errorMessage);
        }

        const updatedApplication = await response.json();
        const index = state.applications.findIndex(app => app.id === id);
        if (index !== -1) {
            state.applications[index] = updatedApplication;
        }
        renderApplications();
        updateStats();
        renderRecentApplications();
        showToast('Application updated successfully', 'success');
        closeAllModals();
    } catch (error) {
        console.error('Error updating application:', error);
        showToast(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

async function deleteApplication(id) {
    if (!confirm('Are you sure you want to delete this application?')) return;

    showLoading(true);
    try {
        const response = await fetch(`${state.apiBase}/applications/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to delete application');
        }

        state.applications = state.applications.filter(app => app.id !== id);
        renderApplications();
        updateStats();
        renderRecentApplications();
        showToast('Application deleted successfully', 'success');
    } catch (error) {
        console.error('Error deleting application:', error);
        showToast(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

async function createResume(data, file) {
    showLoading(true);
    try {
        // Validate inputs
        if (!data.version_name || data.version_name.trim() === '') {
            throw new Error('Version name is required and cannot be empty');
        }
        if (!file) {
            throw new Error('PDF file is required for creating a resume');
        }
        if (file.type !== 'application/pdf') {
            throw new Error('Only PDF files are allowed');
        }

        console.log('Creating resume with:', { version_name: data.version_name, file: file.name });

        const formData = new FormData();
        formData.append('version_name', data.version_name.trim());
        formData.append('file', file);

        const response = await fetch(`${state.apiBase}/resumes`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json();
            const errorMessage = errorData.detail 
                ? Array.isArray(errorData.detail) 
                    ? errorData.detail.map(err => `${err.loc.join('.')}: ${err.msg}`).join('; ')
                    : errorData.detail
                : 'Failed to create resume';
            throw new Error(errorMessage);
        }

        const newResume = await response.json();
        state.resumes.unshift(newResume);
        renderResumes();
        populateResumeDropdown();
        showToast('Resume created successfully', 'success');
        closeAllModals();
    } catch (error) {
        console.error('Error creating resume:', error);
        showToast(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

async function updateResume(id, data, file) {
    showLoading(true);
    try {
        // Validate inputs
        if (!data.version_name || data.version_name.trim() === '') {
            throw new Error('Version name is required and cannot be empty');
        }
        if (file && file.type !== 'application/pdf') {
            throw new Error('Only PDF files are allowed');
        }

        console.log('Updating resume:', { id, version_name: data.version_name, file: file ? file.name : 'No new file' });

        const formData = new FormData();
        formData.append('version_name', data.version_name.trim());
        if (file) {
            formData.append('file', file);
        }

        const response = await fetch(`${state.apiBase}/resumes/${id}`, {
            method: 'PUT',
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json();
            const errorMessage = errorData.detail 
                ? Array.isArray(errorData.detail) 
                    ? errorData.detail.map(err => `${err.loc.join('.')}: ${err.msg}`).join('; ')
                    : errorData.detail
                : 'Failed to update resume';
            throw new Error(errorMessage);
        }

        const updatedResume = await response.json();
        const index = state.resumes.findIndex(res => res.id === id);
        if (index !== -1) {
            state.resumes[index] = updatedResume;
        }
        renderResumes();
        populateResumeDropdown();
        showToast('Resume updated successfully', 'success');
        closeAllModals();
    } catch (error) {
        console.error('Error updating resume:', error);
        showToast(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

async function deleteResume(id) {
    if (!confirm('Are you sure you want to delete this resume?')) return;

    showLoading(true);
    try {
        const response = await fetch(`${state.apiBase}/resumes/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to delete resume');
        }

        state.resumes = state.resumes.filter(res => res.id !== id);
        renderResumes();
        populateResumeDropdown();
        showToast('Resume deleted successfully', 'success');
    } catch (error) {
        console.error('Error deleting resume:', error);
        showToast(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

// Rendering functions
function renderApplications() {
    const container = document.getElementById('applicationsGrid');
    const filteredApps = getFilteredApplications();

    if (filteredApps.length === 0) {
        container.innerHTML = `
            <div class="no-applications">
                <i class="fas fa-inbox"></i>
                <h3>No applications found</h3>
                <p>Start tracking your job applications by adding your first one!</p>
                <button class="btn btn-primary" onclick="openApplicationModal()">
                    <i class="fas fa-plus"></i>
                    Add Your First Application
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = filteredApps.map(app => createApplicationCard(app)).join('');

    container.querySelectorAll('.application-card').forEach((card, index) => {
        card.style.animationDelay = `${index * 0.1}s`;
        card.classList.add('slide-in-right');
    });
}

function createApplicationCard(app) {
    const statusClass = `status-${app.status.toLowerCase()}`;
    const formattedDate = new Date(app.date_applied).toLocaleDateString();
    const resumeName = app.resume_id ? state.resumes.find(res => res.id === app.resume_id)?.version_name || 'Unknown' : 'None';

    return `
        <div class="application-card" data-id="${app.id}">
            <div class="application-header">
                <div class="application-info">
                    <h3>${app.company}</h3>
                    <p>${app.role}</p>
                </div>
                <span class="status-badge ${statusClass}">${app.status}</span>
            </div>
            <div class="application-details">
                <div class="detail-item">
                    <i class="fas fa-calendar"></i>
                    <span>Applied on ${formattedDate}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-globe"></i>
                    <span>${app.platform}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-file-pdf"></i>
                    <span>Resume: ${resumeName}</span>
                </div>
                ${app.notes ? `<div class="detail-item"><i class="fas fa-note-sticky"></i><span>Notes: ${app.notes}</span></div>` : ''}
                ${app.reminder_date ? `<div class="detail-item"><i class="fas fa-bell"></i><span>Reminder: ${new Date(app.reminder_date).toLocaleDateString()}</span></div>` : ''}
            </div>
            <div class="application-actions">
                <button class="btn btn-secondary btn-small" onclick="editApplication(${app.id})">
                    <i class="fas fa-edit"></i>
                    Edit
                </button>
                <button class="btn btn-danger btn-small" onclick="deleteApplication(${app.id})">
                    <i class="fas fa-trash"></i>
                    Delete
                </button>
            </div>
        </div>
    `;
}

function renderRecentApplications() {
    const container = document.getElementById('recentApplications');
    const recent = state.applications
        .sort((a, b) => new Date(b.date_applied) - new Date(a.date_applied))
        .slice(0, 5);

    if (recent.length === 0) {
        container.innerHTML = '<p>No applications yet. Add your first application to get started!</p>';
        return;
    }

    container.innerHTML = recent.map(app => `
        <div class="recent-application">
            <div class="recent-info">
                <h4>${app.company}</h4>
                <p>${app.role} • ${new Date(app.date_applied).toLocaleDateString()}</p>
            </div>
            <span class="status-badge status-${app.status.toLowerCase()}">${app.status}</span>
        </div>
    `).join('');
}

function renderResumes() {
    const container = document.getElementById('resumesGrid');
    if (state.resumes.length === 0) {
        container.innerHTML = `
            <div class="no-applications">
                <i class="fas fa-inbox"></i>
                <h3>No resumes found</h3>
                <p>Start by adding your first resume!</p>
                <button class="btn btn-primary" onclick="openResumeModal()">
                    <i class="fas fa-plus"></i>
                    Add Your First Resume
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = state.resumes.map(res => `
        <div class="resume-card" data-id="${res.id}">
            <div class="resume-header">
                <h3>${res.version_name}</h3>
            </div>
            <div class="resume-details">
                <div class="detail-item">
                    <i class="fas fa-file"></i>
                    <span>${res.file_path.split('/').pop()}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-calendar"></i>
                    <span>Uploaded on ${new Date(res.created_at).toLocaleDateString()}</span>
                </div>
            </div>
            <div class="resume-actions">
                <button class="btn btn-secondary btn-small" onclick="editResume(${res.id})">
                    <i class="fas fa-edit"></i>
                    Edit
                </button>
                <button class="btn btn-danger btn-small" onclick="deleteResume(${res.id})">
                    <i class="fas fa-trash"></i>
                    Delete
                </button>
            </div>
        </div>
    `).join('');

    container.querySelectorAll('.resume-card').forEach((card, index) => {
        card.style.animationDelay = `${index * 0.1}s`;
        card.classList.add('slide-in-right');
    });
}

function updateStats() {
    const stats = {
        total: state.applications.length,
        pending: state.applications.filter(app => app.status === 'Applied').length,
        interview: state.applications.filter(app => app.status === 'Interview').length,
        accepted: state.applications.filter(app => app.status === 'Offer').length,
        rejected: state.applications.filter(app => app.status === 'Rejected').length
    };

    document.getElementById('totalApplications').textContent = stats.total;
    document.getElementById('pendingApplications').textContent = stats.pending;
    document.getElementById('interviewApplications').textContent = stats.interview;
    document.getElementById('acceptedApplications').textContent = stats.accepted;
    document.getElementById('rejectedApplications').textContent = stats.rejected;

    if (state.currentTab === 'analytics') {
        initCharts();
    }
}

function getFilteredApplications() {
    let filtered = [...state.applications];

    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;

    if (searchTerm) {
        filtered = filtered.filter(app =>
            app.company.toLowerCase().includes(searchTerm) ||
            app.role.toLowerCase().includes(searchTerm) ||
            app.platform.toLowerCase().includes(searchTerm)
        );
    }

    if (statusFilter) {
        filtered = filtered.filter(app => app.status === statusFilter);
    }

    return filtered.sort((a, b) => new Date(b.date_applied) - new Date(a.date_applied));
}

function populateResumeDropdown() {
    const select = document.getElementById('resumeId');
    select.innerHTML = '<option value="">Select a resume</option>' + 
        state.resumes.map(res => `<option value="${res.id}">${res.version_name}</option>`).join('');
}

// Modal handling - Completely separate for applications and resumes
function openApplicationModal(item = null) {
    const modal = document.getElementById('applicationModal');
    const title = document.getElementById('applicationModalTitle');
    
    title.textContent = item ? 'Edit Application' : 'Add New Application';
    state.editingApplication = item;
    
    // Reset form
    document.getElementById('applicationForm').reset();
    
    if (item) {
        // Populate form with existing data
        document.getElementById('company').value = item.company || '';
        document.getElementById('role').value = item.role || '';
        document.getElementById('platform').value = item.platform || '';
        document.getElementById('status').value = item.status || 'Applied';
        document.getElementById('dateApplied').value = item.date_applied || '';
        document.getElementById('notes').value = item.notes || '';
        document.getElementById('reminderDate').value = item.reminder_date || '';
        document.getElementById('resumeId').value = item.resume_id || '';
    } else {
        // Set default values for new application
        document.getElementById('dateApplied').valueAsDate = new Date();
        document.getElementById('status').value = 'Applied';
    }
    
    modal.classList.add('active');
}

function openResumeModal(item = null) {
    const modal = document.getElementById('resumeModal');
    const title = document.getElementById('resumeModalTitle');
    
    title.textContent = item ? 'Edit Resume' : 'Add New Resume';
    state.editingResume = item;
    
    document.getElementById('resumeForm').reset();
    if (item) {
        document.getElementById('versionName').value = item.version_name || '';
    }
    
    modal.classList.add('active');
}

function closeAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.classList.remove('active');
    });
    
    document.getElementById('applicationForm').reset();
    document.getElementById('resumeForm').reset();
    state.editingApplication = null;
    state.editingResume = null;
}

// Form handling - Separate functions for application and resume
async function handleApplicationSubmit() {
    console.log('Application form submitted');

    const data = {
        company: document.getElementById('company').value.trim(),
        role: document.getElementById('role').value.trim(),
        platform: document.getElementById('platform').value.trim(),
        status: document.getElementById('status').value,
        date_applied: document.getElementById('dateApplied').value,
        notes: document.getElementById('notes').value.trim() || null,
        reminder_date: document.getElementById('reminderDate').value || null,
        resume_id: document.getElementById('resumeId').value ? parseInt(document.getElementById('resumeId').value) : null
    };

    // Basic validation
    if (!data.company || !data.role || !data.platform || !data.date_applied) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    if (state.editingApplication) {
        console.log('Updating application:', data);
        await updateApplication(state.editingApplication.id, data);
    } else {
        console.log('Creating application with:', data);
        await createApplication(data);
    }
}

async function handleResumeSubmit(e) {
    e.preventDefault();
    console.log('Resume form submitted');

    const formData = new FormData(e.target);
    const data = {
        version_name: formData.get('version_name')?.trim()
    };
    const file = formData.get('file');

    if (state.editingResume) {
        console.log('Updating resume:', data);
        await updateResume(state.editingResume.id, data, file);
    } else {
        console.log('Creating resume with:', { ...data, file: file?.name });
        await createResume(data, file);
    }
}

function editApplication(id) {
    const app = state.applications.find(app => app.id === id);
    if (app) {
        openApplicationModal(app);
    }
}

function editResume(id) {
    const resume = state.resumes.find(res => res.id === id);
    if (resume) {
        openResumeModal(resume);
    }
}

// Chart initialization
function initCharts() {
    const statusData = {
        Applied: state.applications.filter(app => app.status === 'Applied').length,
        Interview: state.applications.filter(app => app.status === 'Interview').length,
        Rejected: state.applications.filter(app => app.status === 'Rejected').length,
        Offer: state.applications.filter(app => app.status === 'Offer').length
    };

    if (state.charts.statusChart) {
        state.charts.statusChart.destroy();
    }

    state.charts.statusChart = new Chart(document.getElementById('statusChart').getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: Object.keys(statusData),
            datasets: [{
                data: Object.values(statusData),
                backgroundColor: ['#667eea', '#42a5f5', '#ff6b6b', '#66bb6a']
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });

    const timeData = {};
    state.applications.forEach(app => {
        const date = new Date(app.date_applied).toLocaleDateString();
        timeData[date] = (timeData[date] || 0) + 1;
    });

    if (state.charts.timeChart) {
        state.charts.timeChart.destroy();
    }

    state.charts.timeChart = new Chart(document.getElementById('timeChart').getContext('2d'), {
        type: 'line',
        data: {
            labels: Object.keys(timeData),
            datasets: [{
                label: 'Applications',
                data: Object.values(timeData),
                borderColor: '#667eea',
                fill: false
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

// Utility functions
function showLoading(show) {
    document.getElementById('loadingOverlay').classList.toggle('active', show);
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type} show`;
    toast.textContent = message;
    document.getElementById('toastContainer').appendChild(toast);

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', init);