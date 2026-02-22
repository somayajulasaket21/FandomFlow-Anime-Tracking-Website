

let genreActive = "all";
const SHOWS_KEY = "fandomflow_shows";
let allShows = [];


const pages = document.querySelectorAll(".page");
const navButtons = document.querySelectorAll(".nav-btn");
const mobileButtons = document.querySelectorAll(".mobile-menu button");
const mobileMenu = document.getElementById("mobileMenu");
const menuBtn = document.querySelector(".menu-btn");
// ===== MAIN ACTION BUTTONS =====
const addShowBtn = document.getElementById("addShowBtn");
const openReviewModalBtn = document.getElementById("openReviewModal");
const openPollModalBtn = document.getElementById("openPollModal");
const openClubModalBtn = document.getElementById("openClubModal");

const USER_KEY = "fandomflow_users";
const SESSION_KEY = "fandomflow_current_user";

function getCurrentUser() {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
}

let currentUser = getCurrentUser();   // ✅ safe now


function getUsers() {
    return JSON.parse(localStorage.getItem(USER_KEY) || "[]");
}

function saveUsers(users) {
    localStorage.setItem(USER_KEY, JSON.stringify(users));
}

function setCurrentUser(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}


function required(...fields) {
    return fields.every(f => f && f.trim() !== "");
}

function showPage(pageId) {

    // Switch visible page
    pages.forEach(p => p.classList.remove("active"));
    document.getElementById(pageId).classList.add("active");

    // Highlight navbar button
    navButtons.forEach(b => b.classList.remove("active"));
    navButtons.forEach(b => {
        if (b.dataset.page === pageId) b.classList.add("active");
    });

    mobileMenu.style.display = "none";

    // 👉 Load Browse grid ONLY when Browse page is opened
    if (pageId === "browse") {
        renderBrowse(allShows);
    }

    // 👉 Load My List every time page opens (keeps data fresh)
    if (pageId === "myList") {
        renderMyList();
    }
}

navButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        showPage(btn.dataset.page);
    });
});

mobileButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        showPage(btn.dataset.page);
    });
});

menuBtn.addEventListener("click", () => {
    mobileMenu.style.display =
        mobileMenu.style.display === "flex" ? "none" : "flex";
});

const grid = document.getElementById("showGrid");

/* LOAD SHOWS FROM JSON */
fetch("shows.json")
    .then(res => res.json())
    .then(shows => {
        renderShows(shows.slice(0, 10)); // Top-10 on home page
    })
    .catch(err => {
        console.error("Failed to load shows.json", err);
    });

/* RENDER SHOW CARDS */
function renderShows(shows) {
    grid.innerHTML = "";

    shows.forEach(show => {
        const card = document.createElement("div");
        card.className = "card";

        card.innerHTML = `
            <div class="card-image">
                <img src="${show.image}">
                <span class="badge">${show.type}</span>
            </div>

            <div class="card-body">
                <h3 class="card-title">${show.title}</h3>

            <p class="card-desc">
                ${show.description.slice(0, 90)}...
            </p>

            <div class="card-footer">
                <span class="genre">${show.genre}</span>
                <span class="rating">⭐ ${show.rating}</span>
            </div>
        </div>
`;



        card.addEventListener("click", () => openDetails(show));
        grid.appendChild(card);
    });
}

const modalOverlay = document.getElementById("modalOverlay");
const closeModalBtn = document.getElementById("closeModal");

const modalImage = document.getElementById("modalImage");
const modalTitle = document.getElementById("modalTitle");
const modalType = document.getElementById("modalType");
const modalGenre = document.getElementById("modalGenre");
const modalRating = document.getElementById("modalRating");
const modalDesc = document.getElementById("modalDesc");

let currentShow = null;

/* OPEN MODAL */
function openDetails(show) {

    currentShow = show;

    // Always use poster image now
    modalImage.src = show.image || "";



    // --- Modal text fields ---
    modalTitle.textContent = show.title;
    modalType.textContent = show.type;
    modalGenre.textContent = show.genre;
    modalRating.textContent = `⭐ ${show.rating}`;
    modalDesc.textContent = show.description;

    // --- Platform tags (text badges) ---
    const platformBox = document.getElementById("platformList");
    platformBox.innerHTML = "";

    (show.platforms || []).forEach(platform => {
        const tag = document.createElement("span");
        tag.className = "platform-tag";
        tag.textContent = platform;
        platformBox.appendChild(tag);
    });

    // --- Show modal ---
    modalOverlay.classList.add("active");
    document.body.style.overflow = "hidden";
}


/* CLOSE MODAL */
function closeModal() {
    modalOverlay.classList.remove("active");
    document.body.style.overflow = "";
}

function deleteShow(id) {

    if (!confirm("Are you sure you want to delete this show?")) return;

    // remove from local storage
    const saved = JSON.parse(localStorage.getItem("fandomflow_shows") || "[]");
    const updated = saved.filter(s => s.id !== id);
    localStorage.setItem("fandomflow_shows", JSON.stringify(updated));

    // remove from in-memory list
    allShows = allShows.filter(s => s.id !== id);

    renderTrendingRows();

    closeModal();
    toast("Show removed");
}


closeModalBtn.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", e => {
    if (e.target === modalOverlay) closeModal();
});
document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeModal();
});

document.querySelectorAll(".status-buttons button").forEach(btn => {
    btn.addEventListener("click", () => {

        if (!currentShow) return;

        const status = btn.dataset.status;
        addToList(currentShow, status);

        modalOverlay.classList.remove("active");
        document.body.style.overflow = "auto";
    });
});


const STORAGE_KEY = "fandomflow_watchlist";

function getList() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}

function saveList(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    document.getElementById("toastContainer").appendChild(t);
    setTimeout(() => t.remove(), 2500);
}


function addToList(show, status) {
    const list = getList();
    const existing = list.find(i => i.id === show.id);

    if (existing) {
        existing.status = status;
    } else {
        list.push({
            ...show,
            status,
            progress: 0,
            episodeCount: show.episodes || show.episodeCount || 0
        });

    }

    saveList(list);
    toast(`${show.title} → ${status.toUpperCase()}`);
    renderMyList();
}

console.log("MY LIST DATA =", getList());


function renderMyList() {

    const list = getList();

    document.querySelectorAll(".list-section").forEach(section => {

        const status = section.dataset.status;
        const grid = section.querySelector(".list-grid");
        grid.innerHTML = "";

        list
            .filter(item => item.status === status)
            .forEach(item => {

                const show = (allShows || []).find(s => s.id == item.id);

                // fallback if show was removed
                const image = show?.image || "";
                const title = show?.title || item.title;

                const episodeCount =
                    show?.episodes ||
                    item.episodeCount ||
                    0;

                const progress = Math.min(item.progress || 0, episodeCount);
                const percent = episodeCount > 0
                    ? (progress / episodeCount) * 100
                    : 0;

                const card = document.createElement("div");
                card.className = "list-card";

                const isPassive =
                    status === "onhold" ||
                    status === "dropped" ||
                    status === "plantowatch";

                card.innerHTML = `
    <img src="${image}">
    <h3>${title}</h3>

    <div class="progress">
        ${progress} / ${episodeCount} episodes
    </div>

    <div class="progress-bar">
        <span style="width:${percent}%"></span>
    </div>

    <div class="controls">

        ${isPassive
                        ? `
                <button onclick="askMoveToWatching(${item.id})">
                    ➜ Move to Watching
                </button>
              `
                        : status === "completed"
                            ? `<span class="badge">Completed</span>`
                            : `
                <button onclick="updateEp(${item.id}, -1)">−</button>
                <button onclick="updateEp(${item.id}, 1)">+</button>
              `
                    }

        <button class="danger" onclick="removeItem(${item.id})">
            ✕
        </button>

    </div>
`;


                grid.appendChild(card);
            });
    });
}

function askMoveToWatching(id) {

    const list = getList();
    const item = list.find(i => i.id === id);
    if (!item) return;

    const ep = prompt(
        `Move "${item.title}" to Watching.\n\nEnter starting episode number:`,
        0
    );

    if (ep === null) return;

    const num = Math.max(0, parseInt(ep) || 0);

    const show = (allShows || []).find(s => s.id == item.id);

    item.status = "watching";
    item.progress = num;

    // ensure correct total episodes
    item.episodeCount =
        show?.episodes ||
        show?.episodeCount ||
        item.episodeCount ||
        0;

    saveList(list);
    toast(`${item.title} → WATCHING (${num} eps tracked)`);
    renderMyList();
}


function updateEp(id, delta) {
    const list = getList();
    const item = list.find(i => i.id === id);
    if (!item) return;

    item.progress = Math.max(0, Math.min(item.episodeCount, item.progress + delta));
    saveList(list);
    renderMyList();
}

function removeItem(id) {
    const list = getList().filter(i => i.id !== id);
    saveList(list);
    toast("Removed from My List");
    renderMyList();
}

renderMyList();
fetch("shows.json")
    .then(r => r.json())
    .then(jsonShows => {
        const local = JSON.parse(localStorage.getItem(SHOWS_KEY) || "[]");

        allShows = [...jsonShows, ...local];

        buildGenreChips(allShows);
        renderTrendingRows(); // ✅ ONLY trending on home
    });


const genreBar = document.getElementById("genreBar");

function buildGenreChips(shows) {

    const genres = new Set();

    // collect unique genres
    shows.forEach(show => {
        show.genre.split(",").forEach(g =>
            genres.add(g.trim())
        );
    });

    genreBar.innerHTML = "";

    // --- ALL chip ---
    const allChip = document.createElement("div");
    allChip.className = "genre-chip active";
    allChip.textContent = "All";

    allChip.onclick = () => {
        genreActive = "all";
        setActiveChip(allChip);
        applyFilters();
    };

    genreBar.appendChild(allChip);

    // --- each genre chip ---
    genres.forEach(genre => {

        const chip = document.createElement("div");
        chip.className = "genre-chip";
        chip.textContent = genre;

        chip.onclick = () => {
            genreActive = genre;
            setActiveChip(chip);
            applyFilters();
        };

        genreBar.appendChild(chip);
    });
}

function setActiveChip(activeChip) {
    document.querySelectorAll(".genre-chip")
        .forEach(c => c.classList.remove("active"));

    activeChip.classList.add("active");
}

const browseGrid = document.getElementById("browseGrid");

function renderBrowse(shows) {
    browseGrid.innerHTML = "";
    shows.forEach(show => {
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
                    <span class="badge"> ${show.type}</span >
                        <img src="${show.image}">
                            <div class="card-body">
                                <h3 class="card-title">${show.title}</h3>
                                <p class="card-desc">${show.description}</p>
                                <div class="card-footer">
                                    <span class="genre">${show.genre}</span>
                                    <span class="rating">⭐ ${show.rating}</span>
                                </div>
                            </div>
                            `;
        card.onclick = () => openDetails(show);
        browseGrid.appendChild(card);
    });
}

function renderTrendingRows() {

    const animeRow = document.getElementById("trendingAnimeRow");
    const movieRow = document.getElementById("trendingMovieRow");

    animeRow.innerHTML = "";
    movieRow.innerHTML = "";

    // ---- Trending Anime ----
    const anime = allShows
        .filter(s => s.type === "Anime")
        .slice(0, 10);   // first 10

    anime.forEach(show => {
        animeRow.appendChild(makeTrendingCard(show));
    });

    // ---- Trending Anime Movies ----
    const movies = allShows
        .filter(s => s.type === "Movie" || s.type === "Anime Movie")
        .slice(0, 10);

    movies.forEach(show => {
        movieRow.appendChild(makeTrendingCard(show));
    });
}

function makeTrendingCard(show) {

    const card = document.createElement("div");
    card.className = "trending-card";

    card.innerHTML = `
                            <img src="${show.image}">
                                <div class="trending-title">${show.title}</div>
                                `;

    card.onclick = () => openDetails(show);

    return card;
}


const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");

if (searchInput) searchInput.addEventListener("input", applyFilters);
if (typeFilter) typeFilter.addEventListener("change", applyFilters);


function applyFilters() {
    const filtered = allShows.filter(s => {

        const q = (searchInput?.value || "").toLowerCase();

        const type = typeFilter?.value || "all";


        const matchesSearch =
            s.title.toLowerCase().includes(q);

        const matchesType =
            (type === "all" || s.type === type);

        const genreString = (s.genre || "").toLowerCase();

        const matchesChipGenre =
            genreActive === "all" ||
            genreString
                .split(",")
                .map(g => g.trim())
                .includes(genreActive.toLowerCase());


        return matchesSearch && matchesType && matchesChipGenre;
    });



    renderBrowse(filtered);
}

function openAddShow() {
    document.getElementById("addShowModal").classList.add("active");
}

function closeAddShow() {
    document.getElementById("addShowModal").classList.remove("active");
}

if (addShowBtn)
    addShowBtn.addEventListener("click", openAddShow);


const addShowModal = document.getElementById("addShowModal");


function saveNewShow() {

    const show = {
        id: Date.now(),
        title: document.getElementById("showTitle").value,
        image: document.getElementById("showImage").value,
        genre: document.getElementById("showGenre").value,
        rating: document.getElementById("showRating").value || 0,
        description: document.getElementById("showDescription").value,
        episodeCount: parseInt(document.getElementById("showEpisodes").value) || 0,
        type: document.getElementById("showType").value
    };

    const local = JSON.parse(localStorage.getItem(SHOWS_KEY) || "[]");
    local.push(show);
    localStorage.setItem(SHOWS_KEY, JSON.stringify(local));

    allShows.push(show);

    renderBrowse(allShows);
    renderTrendingRows();

    closeAddShow();
    toast("New show added!");
}

function saveShow() {
    saveNewShow();
}



const REVIEW_KEY = "fandomflow_reviews";
const reviewsList = document.getElementById("reviewsList");
const reviewModal = document.getElementById("reviewModal");

if (openReviewModalBtn)
    openReviewModalBtn.onclick = openReview;


function openReview() {
    reviewModal.classList.add("active");
    populateReviewShows();
}

function closeReview() {
    reviewModal.classList.remove("active");
}

function populateReviewShows() {
    const select = document.getElementById("reviewShow");
    select.innerHTML = "";

    allShows.forEach(show => {
        const option = document.createElement("option");
        option.value = show.id;
        option.textContent = show.title;
        select.appendChild(option);
    });
}

function saveReview() {
    const review = {
        id: Date.now(),
        showId: reviewShow.value,
        showTitle: reviewShow.options[reviewShow.selectedIndex].text,
        author: reviewAuthor.value || "Anonymous",
        rating: reviewRating.value,
        content: reviewText.value,
        date: new Date().toLocaleDateString()
    };

    const reviews = JSON.parse(localStorage.getItem(REVIEW_KEY) || "[]");
    reviews.unshift(review);
    localStorage.setItem(REVIEW_KEY, JSON.stringify(reviews));

    reviewModal.classList.remove("active");
    toast("Review submitted!");
    renderReviews();
}

function renderReviews() {
    const reviews = JSON.parse(localStorage.getItem(REVIEW_KEY) || "[]");
    reviewsList.innerHTML = "";

    if (reviews.length === 0) {
        reviewsList.innerHTML = "<p style='opacity:0.5'>No reviews yet.</p>";
        return;
    }

    reviews.forEach(r => {
        const card = document.createElement("div");
        card.className = "review-card";
        card.innerHTML = `
                                <div class="review-top">
                                    <div>
                                        <div class="review-author">${r.author}</div>
                                        <div class="review-show">${r.showTitle}</div>
                                    </div>
                                    <div class="review-rating">⭐ ${r.rating}</div>
                                </div>
                                <div class="review-text">"${r.content}"</div>
                                <div class="review-date">${r.date}</div>
                                `;
        reviewsList.appendChild(card);
    });
}
renderReviews();

const POLL_KEY = "fandomflow_polls";
const pollsList = document.getElementById("pollsList");
const pollModal = document.getElementById("pollModal");

if (openPollModalBtn)
    openPollModalBtn.onclick = () =>
        pollModal.classList.add("active");


function closePoll() {
    pollModal.classList.remove("active");
}

function createPoll() {
    const poll = {
        id: Date.now(),
        question: pollQuestion.value,
        options: [
            { text: pollOpt1.value, votes: 0 },
            { text: pollOpt2.value, votes: 0 }
        ],
        totalVotes: 0,
        userVotedIndex: null
    };

    const polls = JSON.parse(localStorage.getItem(POLL_KEY) || "[]");
    polls.unshift(poll);
    localStorage.setItem(POLL_KEY, JSON.stringify(polls));

    pollModal.classList.remove("active");
    toast("Poll created!");
    renderPolls();
}

function vote(pollId, optionIndex) {
    const polls = JSON.parse(localStorage.getItem(POLL_KEY) || "[]");
    const poll = polls.find(p => p.id === pollId);

    if (!poll || poll.userVotedIndex !== null) return;

    poll.options[optionIndex].votes++;
    poll.totalVotes++;
    poll.userVotedIndex = optionIndex;

    localStorage.setItem(POLL_KEY, JSON.stringify(polls));
    renderPolls();
}

function renderPolls() {
    const polls = JSON.parse(localStorage.getItem(POLL_KEY) || "[]");
    pollsList.innerHTML = "";

    if (polls.length === 0) {
        pollsList.innerHTML = "<p style='opacity:.5'>No polls yet.</p>";
        return;
    }

    polls.forEach(poll => {
        const card = document.createElement("div");
        card.className = "poll-card";

        card.innerHTML = `
                                <div class="poll-question">${poll.question}</div>
                                ${poll.options.map((opt, i) => {
            const percent = poll.totalVotes
                ? (opt.votes / poll.totalVotes) * 100
                : 0;

            return `
          <div class="poll-option ${poll.userVotedIndex !== null ? "disabled" : ""}"
               onclick="vote(${poll.id}, ${i})">
            <div class="poll-bar" style="width:${percent}%"></div>
            <div class="poll-content">
              <span>${opt.text}</span>
              ${poll.userVotedIndex !== null
                    ? `<span>${percent.toFixed(0)}%</span>`
                    : ""}
            </div>
          </div>
        `;
        }).join("")}
                                <div class="poll-footer">
                                    ${poll.totalVotes} votes
                                </div>
                                `;

        pollsList.appendChild(card);
    });
}
renderPolls();

const CLUB_KEY = "fandomflow_clubs";
const MSG_KEY = "fandomflow_club_messages";

const clubsGrid = document.getElementById("clubsGrid");
const clubChatModal = document.getElementById("clubChatModal");
const chatBox = document.getElementById("chatBox");
const clubTitle = document.getElementById("clubTitle");

let activeClub = null;
const username = "Guest"; // later from profile

function seedClubs() {
    if (!localStorage.getItem(CLUB_KEY)) {
        const clubs = [
            { id: 1, name: "Anime Fans", description: "Discuss latest anime releases", members: 120 },
            { id: 2, name: "Series Addicts", description: "Binge-worthy series talks", members: 98 },
            { id: 3, name: "Movie Buffs", description: "Cinema, classics & reviews", members: 76 }
        ];
        localStorage.setItem(CLUB_KEY, JSON.stringify(clubs));
    }
}
seedClubs();

function renderClubs() {
    if (!clubsGrid) return;
    const clubs = JSON.parse(localStorage.getItem(CLUB_KEY));
    clubsGrid.innerHTML = "";

    clubs.forEach(club => {
        const card = document.createElement("div");
        card.className = "club-card";
        card.innerHTML = `
                                <h3>${club.name}</h3>
                                <p>${club.description}</p>
                                <p style="font-size:12px;color:#888">${club.members} members</p>
                                <button class="btn-primary" onclick="openClubChat(${club.id})">Open Chat</button>
                                `;
        clubsGrid.appendChild(card);
    });
}

function openClubChat(id) {
    const clubs = JSON.parse(localStorage.getItem(CLUB_KEY));
    activeClub = clubs.find(c => c.id === id);

    clubTitle.textContent = activeClub.name;
    clubChatModal.classList.add("active");
    renderMessages();
}

function closeClubChat() {
    clubChatModal.classList.remove("active");
    activeClub = null;
}

function renderMessages() {
    const messages = JSON.parse(localStorage.getItem(MSG_KEY) || "[]");
    chatBox.innerHTML = "";

    messages
        .filter(m => m.clubId === activeClub.id)
        .forEach(m => {
            const div = document.createElement("div");
            div.className = "chat-msg";
            div.innerHTML = `
                                <div class="chat-user">${m.user}</div>
                                <div class="chat-text">${m.text}</div>
                                <div class="chat-time">${m.time}</div>
                                `;
            chatBox.appendChild(div);
        });

    chatBox.scrollTop = chatBox.scrollHeight;
}

function sendMessage() {
    if (!chatMessage.value.trim()) return;

    const messages = JSON.parse(localStorage.getItem(MSG_KEY) || "[]");
    messages.push({
        clubId: activeClub.id,
        user: username,
        text: chatMessage.value,
        time: new Date().toLocaleTimeString()
    });

    localStorage.setItem(MSG_KEY, JSON.stringify(messages));
    chatMessage.value = "";
    renderMessages();
}
renderClubs();


function renderProfile() {

    const user = JSON.parse(localStorage.getItem(USER_KEY) || "null");
    if (!user) return;

    const list = getList();   // <-- ADD THIS
    const reviews = JSON.parse(localStorage.getItem(REVIEW_KEY) || "[]"); // <-- ADD THIS

    document.getElementById("profileName").textContent = user.name || "User";
    document.getElementById("joinDate").textContent = user.joined || "-";

    // Total shows
    document.getElementById("statShows").textContent = list.length;

    // Completed
    const completed = list.filter(i => i.status === "completed").length;
    document.getElementById("statCompleted").textContent = completed;

    // Episodes watched
    const episodes = list.reduce((s, i) => s + (i.progress || 0), 0);
    document.getElementById("statEpisodes").textContent = episodes;

    // Days watched (24 min per ep)
    const minutes = episodes * 24;
    document.getElementById("statDays").textContent =
        (minutes / 1440).toFixed(1);

    // Average rating
    const avg =
        reviews.reduce((s, r) => s + Number(r.rating), 0) /
        (reviews.length || 1);
    document.getElementById("statRating").textContent = avg.toFixed(2);

    // Top genre
    const genreMap = {};
    list.forEach(i => {
        genreMap[i.genre] = (genreMap[i.genre] || 0) + 1;
    });

    const topGenre =
        Object.entries(genreMap).sort((a, b) => b[1] - a[1])[0]?.[0] || "–";

    document.getElementById("statGenre").textContent = topGenre;
}
renderProfile();

const THEME_KEY = "fandomflow_theme";
const themeBtn = document.querySelector(".icon-btn");

function applyTheme(mode) {
    document.body.classList.toggle("light", mode === "light");
    localStorage.setItem(THEME_KEY, mode);
    themeBtn.textContent = mode === "light" ? "🌙" : "☀";
}

applyTheme(localStorage.getItem(THEME_KEY) || "dark");


themeBtn.addEventListener("click", () => {
    const mode = document.body.classList.contains("light")
        ? "dark"
        : "light";

    applyTheme(mode);
});


function changeUsername() {
    const name = prompt("Enter username");
    if (!name) return;
    const user = JSON.parse(localStorage.getItem(USER_KEY));
    user.name = name;
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    renderProfile();
    toast("Username updated");
}

function exportData() {
    const data = {
        shows: localStorage.getItem("fandomflow_shows"),
        list: localStorage.getItem("fandomflow_watchlist"),
        reviews: localStorage.getItem("fandomflow_reviews"),
        polls: localStorage.getItem("fandomflow_polls"),
        clubs: localStorage.getItem("fandomflow_club_messages")
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "fandomflow-backup.json";
    a.click();
}

function importData(file) {
    const reader = new FileReader();
    reader.onload = e => {
        const data = JSON.parse(e.target.result);
        Object.keys(data).forEach(k => localStorage.setItem(k, data[k]));
        location.reload();
    };
    reader.readAsText(file);
}

const navSearch = document.querySelector(".search-box input");

if (navSearch)
    navSearch.addEventListener("input", e => {

        const query = e.target.value.toLowerCase();

        const filtered = allShows.filter(show =>
            show.title.toLowerCase().includes(query)
        );

        renderBrowse(filtered);
        showPage("browse");
    });



function track(event) {
    const stats = JSON.parse(localStorage.getItem("ff_stats")) || {
        views: 0,
        reviews: 0,
        polls: 0,
        time: 0
    };

    stats[event]++;
    localStorage.setItem("ff_stats", JSON.stringify(stats));
}


const themeToggle = document.getElementById("themeToggle");


function openProfile() {
    document.querySelectorAll(".page").forEach(p => p.style.display = "none");
    document.getElementById("profilePage").style.display = "block";

    document.getElementById("profileName").textContent =
        localStorage.getItem("ff_user") || "User";

    const stats = JSON.parse(localStorage.getItem("ff_stats")) || {};
    document.getElementById("statViews").textContent = stats.views || 0;
    document.getElementById("statReviews").textContent = stats.reviews || 0;
    document.getElementById("statPolls").textContent = stats.polls || 0;
}

// ==========================
//  ACTION BUTTON LISTENERS
// ==========================

// --- Add Show ---
if (addShowBtn)
    addShowBtn.onclick = () => addShowModal.classList.add("active");

// --- Add Review ---
if (openReviewModalBtn)
    openReviewModalBtn.onclick = () => openReview();

// --- Add Poll ---
if (openPollModalBtn)
    openPollModalBtn.onclick = () => pollModal.classList.add("active");

// --- Add Club ---
if (openClubModalBtn) {
    openClubModalBtn.onclick = () => {
        alert("Club creation modal not implemented yet");
    };
}
