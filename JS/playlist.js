// ==========================================
// PLAYLIST PAGE LOGIC
// ==========================================

// Global variable to track the currently selected playlist index
let currentPlaylistIndex = null;
// We load the user once when the page opens
let currentUser = JSON.parse(sessionStorage.getItem('currentUser'));

document.addEventListener('DOMContentLoaded', () => {

    // 1. Check Auth (User Login Status)
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    // 2. Handle Logout
    document.getElementById('logoutBtn').addEventListener('click', () => {
        sessionStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    });

    // 3. Initial Load of Playlists
    loadPlaylists();

    // 4. Handle "Create New Playlist" Button (Sidebar)
    document.getElementById('createPlaylistBtn').addEventListener('click', () => {
        const name = prompt("Enter new playlist name:");
        if (name) {
            createNewPlaylist(name);
        }
    });

    // 5. Handle "Delete Playlist" Button
    document.getElementById('deletePlaylistBtn').addEventListener('click', () => {
        if (currentPlaylistIndex === null) return;

        if (confirm("Are you sure you want to delete this entire playlist?")) {
            deletePlaylist(currentPlaylistIndex);
        }
    });

    // 6. Handle Search/Filter Input
    document.getElementById('filterInput').addEventListener('input', (e) => {
        const filterText = e.target.value.toLowerCase();
        const songs = document.querySelectorAll('.song-item');

        songs.forEach(song => {
            const title = song.querySelector('.song-title').innerText.toLowerCase();
            if (title.includes(filterText)) {
                song.style.display = 'flex';
            } else {
                song.style.display = 'none';
            }
        });
    });

    // --- 7. NEW: Handle MP3 Upload ---
    const uploadBtn = document.getElementById('uploadMp3Btn');
    const fileInput = document.getElementById('mp3Input');

    if (uploadBtn && fileInput) {
        // Trigger file selection when button is clicked
        uploadBtn.addEventListener('click', () => {
            fileInput.click();
        });

        // Handle file selection
        fileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            // Validate file type
            if (file.type !== 'audio/mpeg' && !file.name.endsWith('.mp3')) {
                alert('Please select a valid MP3 file.');
                return;
            }

            // Ask user for playlist name
            const playlistName = prompt("Enter existing playlist name to save this song to:");
            if (!playlistName) {
                fileInput.value = ''; // Reset input
                return;
            }

            // Prepare data for server
            const formData = new FormData();
            formData.append('mp3file', file);
            formData.append('username', currentUser.username);
            formData.append('playlistName', playlistName);

            try {
                // Send to Server
                const response = await fetch('http://localhost:3000/upload', {
                    method: 'POST',
                    body: formData
                });

                if (response.ok) {
                    const newSong = await response.json();

                    // Update Local State immediately
                    if (!currentUser.playlists) currentUser.playlists = [];

                    let targetPlaylist = currentUser.playlists.find(p => p.name === playlistName);

                    // If playlist didn't exist, create it locally too
                    if (!targetPlaylist) {
                        targetPlaylist = { name: playlistName, songs: [] };
                        currentUser.playlists.push(targetPlaylist);
                    }

                    targetPlaylist.songs.push(newSong);

                    // Update Session Storage
                    sessionStorage.setItem('currentUser', JSON.stringify(currentUser));

                    alert('Song uploaded successfully!');

                    // Refresh Sidebar
                    loadPlaylists();

                    // If we are currently viewing this playlist, refresh the view
                    const pIndex = currentUser.playlists.findIndex(p => p.name === playlistName);
                    if (currentPlaylistIndex === pIndex) {
                        showPlaylistContent(pIndex);
                    }
                } else {
                    const errorText = await response.text();
                    alert('Upload failed: ' + errorText);
                }
            } catch (err) {
                console.error(err);
                alert('Error uploading file. Is the server running?');
            }

            // Reset input so we can upload the same file again if needed
            fileInput.value = '';
        });
    }
});

// ==========================================
// SERVER SYNC FUNCTION
// ==========================================

function savePlaylistsToServer() {
    // 1. Update SessionStorage (so page reloads keep data)
    sessionStorage.setItem('currentUser', JSON.stringify(currentUser));

    // 2. Send to Node.js Server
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
                console.log("Saved to server successfully");
            } else {
                console.error("Failed to save to server");
            }
        })
        .catch(err => console.error("Error connecting to server:", err));
}

// ==========================================
// FUNCTIONS
// ==========================================

function loadPlaylists() {
    const playlistList = document.getElementById('playlistList');
    playlistList.innerHTML = ''; // Clear current list

    // Check if playlists exist
    if (!currentUser.playlists || currentUser.playlists.length === 0) {
        playlistList.innerHTML = '<li style="cursor:default; color:#888;">No playlists yet</li>';
        return;
    }

    // Render list
    currentUser.playlists.forEach((playlist, index) => {
        const li = document.createElement('li');
        li.innerText = playlist.name;

        // Click event to show songs
        li.onclick = () => {
            // Remove 'active' class from all
            document.querySelectorAll('.playlist-list li').forEach(item => item.classList.remove('active'));
            // Add 'active' to clicked
            li.classList.add('active');

            showPlaylistContent(index);
        };

        playlistList.appendChild(li);
    });
}

function createNewPlaylist(name) {
    // Create array if missing
    if (!currentUser.playlists) currentUser.playlists = [];

    // Add new playlist locally
    currentUser.playlists.push({ name: name, songs: [] });

    // Save to Server
    savePlaylistsToServer();

    // Refresh Sidebar
    loadPlaylists();
}

function showPlaylistContent(index) {
    currentPlaylistIndex = index;
    const playlist = currentUser.playlists[index];

    // Update Header
    document.getElementById('playlistHeader').style.display = 'block';
    document.getElementById('currentPlaylistTitle').innerText = playlist.name;
    document.getElementById('songsContainer').innerHTML = ''; // Clear songs

    // Render Songs
    if (!playlist.songs || playlist.songs.length === 0) {
        document.getElementById('songsContainer').innerHTML = '<p>No songs in this playlist yet.</p>';
        return;
    }

    playlist.songs.forEach((song, songIndex) => {
        const div = document.createElement('div');
        div.classList.add('song-item');

        // Note the change here in 'playAudio': passing src, id, and isLocal
        div.innerHTML = `
            <img src="${song.image}" alt="thumb" class="song-thumb" onclick="playAudio('${song.src}', '${song.id}', ${song.isLocal})">
            <div class="song-details">
                <div class="song-title">${song.title}</div>
            </div>
            <div class="song-actions">
                <button class="btn-danger" onclick="deleteSong(${index}, ${songIndex})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        document.getElementById('songsContainer').appendChild(div);
    });
}

function deleteSong(playlistIndex, songIndex) {
    if (!confirm("Remove this song?")) return;

    // Remove song locally
    currentUser.playlists[playlistIndex].songs.splice(songIndex, 1);

    // Save to Server
    savePlaylistsToServer();

    // Refresh View
    showPlaylistContent(playlistIndex);
}

function deletePlaylist(index) {
    // Remove playlist locally
    currentUser.playlists.splice(index, 1);

    // Save to Server
    savePlaylistsToServer();

    // Reset UI
    document.getElementById('playlistHeader').style.display = 'none';
    document.getElementById('songsContainer').innerHTML = '<p class="placeholder-text">Select a playlist from the side to view songs.</p>';
    currentPlaylistIndex = null;

    // Refresh Sidebar
    loadPlaylists();
}

// ==========================================
// PLAYER LOGIC (UPDATED)
// ==========================================

function playAudio(src, id, isLocal) {
    const modal = document.getElementById('videoModal');
    const playerContainer = document.getElementById('playerContainer');

    if (isLocal) {
        // --- MP3 Player ---
        playerContainer.innerHTML = `
            <audio controls autoplay style="width: 100%; margin-top: 20px;">
                <source src="${src}" type="audio/mpeg">
                Your browser does not support the audio element.
            </audio>
        `;
    } else {
        // --- YouTube Player ---
        playerContainer.innerHTML = `
            <iframe width="100%" height="450" 
            src="https://www.youtube.com/embed/${id}?autoplay=1" 
            frameborder="0" allow="autoplay; encrypted-media" allowfullscreen>
            </iframe>
        `;
    }

    modal.style.display = 'flex';

    const closeBtn = document.querySelector('.close-modal');
    closeBtn.onclick = () => {
        modal.style.display = 'none';
        playerContainer.innerHTML = '';
    };

    window.onclick = (event) => {
        if (event.target == modal) {
            modal.style.display = 'none';
            playerContainer.innerHTML = '';
        }
    };
}