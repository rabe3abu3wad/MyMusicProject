// ==========================================
// YOUTUBE SEARCH & PLAYLIST LOGIC
// ==========================================

const API_KEY = 'AIzaSyBDFpWchvFfXzxZQPvL4HYRTVbPQOfu5yE';

// Variable to store the video currently being added
let currentVideoToAdd = null;

document.addEventListener('DOMContentLoaded', () => {

    // 1. Check Auth (User Login Status)
    const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));

    // If no user found, redirect to login
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    // 2. Display User Info
    const welcomeMsg = document.getElementById('welcomeMsg');
    const userAvatar = document.getElementById('userAvatar');
    const logoutBtn = document.getElementById('logoutBtn');

    welcomeMsg.textContent = `Welcome, ${currentUser.firstName}`;

    if (currentUser.imageURL) {
        userAvatar.src = currentUser.imageURL;
    } else {
        userAvatar.src = 'assets/default-user.png';
    }

    userAvatar.onerror = function () {
        this.src = 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
    };

    // 3. Handle Logout
    logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    });

    console.log("Search Page Loaded for user:", currentUser.username);


    // ==========================================
    // 4. SEARCH FUNCTIONALITY
    // ==========================================

    const searchBtn = document.getElementById('searchBtn');
    const searchInput = document.getElementById('searchInput');
    const resultsContainer = document.getElementById('resultsContainer');

    // Function to fetch videos from YouTube
    async function searchVideos() {
        const query = searchInput.value.trim();

        if (!query) {
            alert("Please enter a search term");
            return;
        }

        try {
            resultsContainer.innerHTML = '<p style="text-align:center; width:100%;">Searching...</p>';

            const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=12&q=${query}&type=video&key=${API_KEY}`;

            const response = await fetch(url);
            const data = await response.json();

            if (data.error) {
                console.error("YouTube API Error:", data.error);
                resultsContainer.innerHTML = `<p style="color:red; text-align:center;">Error: ${data.error.message}</p>`;
                return;
            }

            displayVideos(data.items);

        } catch (error) {
            console.error("Fetch error:", error);
            resultsContainer.innerHTML = '<p style="color:red; text-align:center;">Something went wrong. Check console.</p>';
        }
    }

    function displayVideos(videos) {
        resultsContainer.innerHTML = '';

        if (!videos || videos.length === 0) {
            resultsContainer.innerHTML = '<p>No results found.</p>';
            return;
        }

        videos.forEach(video => {
            const videoId = video.id.videoId;
            const title = video.snippet.title;
            const thumb = video.snippet.thumbnails.medium.url;
            const channel = video.snippet.channelTitle;

            const card = document.createElement('div');
            card.classList.add('video-card');

            // Note: Added .replace for title to escape quotes safely
            card.innerHTML = `
                <img src="${thumb}" alt="${title}" class="video-thumb" onclick="playVideo('${videoId}')">
                <div class="video-info">
                    <h3 class="video-title" title="${title}">${title}</h3>
                    <div class="video-stats">
                        <span>${channel}</span>
                    </div>
                    <button class="add-fav-btn" onclick="openAddToPlaylist('${videoId}', '${title.replace(/'/g, "&apos;")}', '${thumb}')">
                        <i class="far fa-heart"></i> Add to Favorites
                    </button>
                </div>
            `;

            resultsContainer.appendChild(card);
        });
    }

    // Event Listeners for Search
    searchBtn.addEventListener('click', searchVideos);

    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchVideos();
    });

    // ==========================================
    // 5. PLAYLIST MODAL EVENT LISTENERS
    // ==========================================

    // Save Button inside the Playlist Modal
    const saveBtn = document.getElementById('saveToPlaylistBtn');
    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            const selectElem = document.getElementById('playlistSelect');
            const newPlaylistInput = document.getElementById('newPlaylistName');

            const selectedPlaylist = selectElem.value;
            const newPlaylistName = newPlaylistInput.value.trim();

            if (!selectedPlaylist && !newPlaylistName) {
                alert("Please select a playlist or create a new one.");
                return;
            }

            // Determine target playlist name
            const targetPlaylistName = newPlaylistName || selectedPlaylist;

            saveVideoToUser(targetPlaylistName, currentVideoToAdd);
        });
    }
});

// ==========================================
// 6. GLOBAL FUNCTIONS (Called from HTML)
// ==========================================

function playVideo(videoId) {
    const modal = document.getElementById('videoModal');
    const playerContainer = document.getElementById('playerContainer');

    playerContainer.innerHTML = `
        <iframe width="100%" height="450" 
        src="https://www.youtube.com/embed/${videoId}?autoplay=1" 
        frameborder="0" allow="autoplay; encrypted-media" allowfullscreen>
        </iframe>
    `;

    modal.style.display = 'flex';

    // Close Modal Logic
    const closeBtn = document.querySelector('.close-modal');
    closeBtn.onclick = () => {
        modal.style.display = 'none';
        playerContainer.innerHTML = '';
    };
}

// Open the "Add to Playlist" Modal
function openAddToPlaylist(videoId, title, thumbnail) {
    // 1. Save video details temporarily
    currentVideoToAdd = {
        id: videoId,
        title: title,
        image: thumbnail,
        createdAt: new Date().toISOString()
    };

    const modal = document.getElementById('playlistModal');
    const titleElem = document.getElementById('selectedVideoTitle');
    const selectElem = document.getElementById('playlistSelect');
    const newPlaylistInput = document.getElementById('newPlaylistName');

    // 2. Setup UI
    titleElem.innerText = title;
    newPlaylistInput.value = '';
    modal.style.display = 'flex';

    // 3. Load user's existing playlists (FROM SESSION NOW, NOT LOCALSTORAGE)
    selectElem.innerHTML = '<option value="">-- Choose Playlist --</option>';

    const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));

    if (currentUser && currentUser.playlists) {
        currentUser.playlists.forEach(playlist => {
            const option = document.createElement('option');
            option.value = playlist.name;
            option.innerText = playlist.name;
            selectElem.appendChild(option);
        });
    }

    // 4. Handle Close Button for Playlist Modal
    const closePlaylistBtn = document.querySelector('.close-playlist');
    if (closePlaylistBtn) {
        closePlaylistBtn.onclick = () => {
            modal.style.display = 'none';
        };
    }
}

// === NEW SERVER SAVE LOGIC ===
function saveVideoToUser(playlistName, videoObj) {
    // A. Get Data from Session
    const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));

    if (!currentUser) {
        alert("Please login first");
        return;
    }

    // B. Find or Create Playlist
    // Initialize playlists array if it doesn't exist
    if (!currentUser.playlists) currentUser.playlists = [];

    let playlist = currentUser.playlists.find(p => p.name === playlistName);

    if (!playlist) {
        // Create new
        playlist = { name: playlistName, songs: [] };
        currentUser.playlists.push(playlist);
    }

    // C. Check for duplicates
    const songExists = playlist.songs.find(s => s.id === videoObj.id);
    if (songExists) {
        alert("This song is already in the playlist!");
        return;
    }

    // D. Add song locally first (for speed)
    playlist.songs.push(videoObj);

    // E. Save to Server
    fetch('http://localhost:3000/update-playlists', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            username: currentUser.username,
            playlists: currentUser.playlists
        })
    })
        .then(response => {
            if (response.ok) {
                // Success! Update Session Storage to match
                sessionStorage.setItem('currentUser', JSON.stringify(currentUser));

                // Close and Notify
                document.getElementById('playlistModal').style.display = 'none';
                alert(`Added to "${playlistName}" successfully!`);
            } else {
                alert("Error saving to server.");
            }
        })
        .catch(err => {
            console.error("Server error:", err);
            alert("Failed to connect to server.");
        });
}

// Global window click to close modals when clicking outside
window.onclick = (event) => {
    const pModal = document.getElementById('playlistModal');
    const vModal = document.getElementById('videoModal');

    if (pModal && event.target == pModal) {
        pModal.style.display = 'none';
    }

    if (vModal && event.target == vModal) {
        vModal.style.display = 'none';
        document.getElementById('playerContainer').innerHTML = '';
    }
};