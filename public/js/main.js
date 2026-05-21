// State Management
let currentCategory = 'all';
let searchQuery = '';
let currentPage = 1;
let totalPages = 1;
let isLoading = false;

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initMobileNav();
    if (document.getElementById('portfolioGrid')) {
        initInfiniteScroll();
        fetchProjects();
        setupEventListeners();
        const pagination = document.getElementById('paginationContainer');
        if (pagination) pagination.style.display = 'none';
    }
});

/* Dark / Light Theme Logic */
function initTheme() {
    const themeBtn = document.getElementById('themeBtn');
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
        });
    }
}

/* Mobile Responsive Navigation Toggle */
function initMobileNav() {
    const toggle = document.querySelector('.menu-toggle');
    const links = document.querySelector('.nav-links');
    
    if (toggle && links) {
        toggle.addEventListener('click', () => {
            links.classList.toggle('active');
        });
        links.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => links.classList.remove('active'));
        });
    }
}

/* Event Binding for Search & Filter Controls */
function setupEventListeners() {
    const filterContainer = document.getElementById('filterContainer');
    const searchBar = document.getElementById('searchBar');

    filterContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('filter-btn')) {
            filterContainer.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            currentCategory = e.target.dataset.category;
            currentPage = 1;
            totalPages = 1;
            fetchProjects();
        }
    });

    let debounceTimeout;
    searchBar.addEventListener('input', (e) => {
        clearTimeout(debounceTimeout);
        debounceTimeout = setTimeout(() => {
            searchQuery = e.target.value;
            currentPage = 1;
            totalPages = 1;
            fetchProjects();
        }, 300);
    });
}

function initInfiniteScroll() {
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    window.addEventListener('resize', checkLoadMore, { passive: true });
}

function onWindowScroll() {
    if (isLoading || currentPage >= totalPages) return;
    const scrollPosition = window.innerHeight + window.pageYOffset;
    const triggerAt = document.documentElement.scrollHeight - 250;
    if (scrollPosition >= triggerAt) {
        loadNextPage();
    }
}

function checkLoadMore() {
    if (isLoading || currentPage >= totalPages) return;
    if (document.documentElement.scrollHeight <= window.innerHeight + 100) {
        loadNextPage();
    }
}

function loadNextPage() {
    if (isLoading || currentPage >= totalPages) return;
    currentPage += 1;
    fetchProjects(true);
}

/* Async Core: Data Fetching and Dynamic Rendering */
async function fetchProjects(isLoadMore = false) {
    const grid = document.getElementById('portfolioGrid');
    const loadingContent = '<div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-secondary);">Loading visual database...</div>';

    if (!isLoadMore) {
        grid.innerHTML = loadingContent;
    } else {
        const loader = document.createElement('div');
        loader.id = 'loadMoreIndicator';
        loader.style.cssText = 'grid-column: 1/-1; text-align: center; padding: 2rem; color: var(--text-secondary);';
        loader.innerText = 'Loading more projects...';
        grid.appendChild(loader);
    }

    isLoading = true;

    try {
        const url = `/api/projects?category=${currentCategory}&search=${searchQuery}&page=${currentPage}&limit=6`;
        const res = await fetch(url);
        const data = await res.json();

        totalPages = data.totalPages || 1;

        if (!isLoadMore) {
            if (data.projects.length === 0) {
                grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-secondary);">No matching assets found.</div>';
                return;
            }
            renderGrid(data.projects);
        } else {
            const loader = document.getElementById('loadMoreIndicator');
            if (loader) loader.remove();

            if (data.projects.length === 0) {
                const endMessage = document.createElement('div');
                endMessage.style.cssText = 'grid-column: 1/-1; text-align: center; padding: 2rem; color: var(--text-secondary);';
                endMessage.innerText = 'No more projects to load.';
                grid.appendChild(endMessage);
                return;
            }
            appendGrid(data.projects);
        }
    } catch (err) {
        const errorMessage = '<div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: red;">Error connecting to API context.</div>';
        if (!isLoadMore) {
            grid.innerHTML = errorMessage;
        } else {
            const loader = document.getElementById('loadMoreIndicator');
            if (loader) loader.remove();
            grid.insertAdjacentHTML('beforeend', errorMessage);
        }
    } finally {
        isLoading = false;
        checkLoadMore();
    }
}

function renderGrid(projects) {
    const grid = document.getElementById('portfolioGrid');
    grid.innerHTML = projects.map(project => `
        <a href="project-detail.html?id=${project._id}" class="project-card">
            <div class="card-img-wrapper">
                <img src="${project.thumbnail}" alt="${escapeHtml(project.title)}" loading="lazy">
            </div>
            <div class="card-content">
                <p class="card-category">${applyBattambangIfKhmer(project.category)}</p>
                <h3 class="card-title">${applyBattambangIfKhmer(project.title)}</h3>
            </div>
        </a>
    `).join('');
}

function appendGrid(projects) {
    const grid = document.getElementById('portfolioGrid');
    grid.insertAdjacentHTML('beforeend', projects.map(project => `
        <a href="project-detail.html?id=${project._id}" class="project-card">
            <div class="card-img-wrapper">
                <img src="${project.thumbnail}" alt="${escapeHtml(project.title)}" loading="lazy">
            </div>
            <div class="card-content">
                <p class="card-category">${applyBattambangIfKhmer(project.category)}</p>
                <h3 class="card-title">${applyBattambangIfKhmer(project.title)}</h3>
            </div>
        </a>
    `).join(''));
}

function applyBattambangIfKhmer(text) {
    const escaped = escapeHtml(text);
    return /[\u1780-\u17FF\u19E0-\u19FF]/.test(text)
        ? `<span style="font-family:'Battambang', sans-serif;">${escaped}</span>`
        : escaped;
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
