(() => {
      const media = document.getElementById("media");
      const stageVideo = document.getElementById("stageVideo");
      const seekBar = document.getElementById("seekBar");
      const volumeBar = document.getElementById("volumeBar");
      const playButton = document.getElementById("playButton");
      const toast = document.getElementById("toast");
      let isSeeking = false;
      let playlist = [];
      let currentIndex = -1;

      const formatTime = (seconds) => {
        if (!Number.isFinite(seconds)) return "0:00";
        return `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60).toString().padStart(2,"0")}`;
      };
      const showToast = (message) => {
        toast.textContent = message;
        toast.classList.add("show");
        setTimeout(() => toast.classList.remove("show"), 2600);
      };
      const setPlaying = (playing) => {
        playButton.textContent = playing ? "Ⅱ" : "▶";
        playButton.setAttribute("aria-label",playing ? "Pause" : "Play");
      };

      const renderPlaylist = () => {
        const playlistList = document.getElementById("playlistList");
        const playlistCount = document.getElementById("playlistCount");
        playlistCount.textContent = `${playlist.length} ${playlist.length === 1 ? "song" : "songs"}`;
        playlistList.replaceChildren();
        if (!playlist.length) {
          const empty = document.createElement("div");
          empty.className = "playlist-empty";
          empty.textContent = "Playlist is empty";
          playlistList.append(empty);
          return;
        }
        playlist.forEach((item,index) => {
          const row = document.createElement("div");
          row.className = `playlist-item${index === currentIndex ? " active" : ""}`;
          row.innerHTML =
            `<span class="playlist-number">${index === currentIndex ? "▶" : index + 1}</span>` +
            `<span class="playlist-name"></span>` +
            `<button class="playlist-remove" type="button" title="Remove song" aria-label="Remove song">×</button>`;
          row.querySelector(".playlist-name").textContent = item.name;
          row.addEventListener("click",() => playPlaylistIndex(index,true));
          row.querySelector(".playlist-remove").addEventListener("click",(event) => {
            event.stopPropagation();
            removePlaylistIndex(index);
          });
          playlistList.append(row);
        });
      };

      const playPlaylistIndex = async (index, autoplay = false) => {
        if (index < 0 || index >= playlist.length) return;
        currentIndex = index;
        const item = playlist[index];
        media.src = item.url;
        media.load();
        document.getElementById("stage").classList.add("has-video");
        stageVideo.src = item.url;
        stageVideo.load();
        document.getElementById("trackName").textContent = item.name;
        document.getElementById("trackArtist").textContent = `Track ${index + 1} of ${playlist.length}`;
        renderPlaylist();
        if (autoplay) {
          try { await media.play(); } catch { showToast("Press play to start this song."); }
        }
      };

      const removePlaylistIndex = (index) => {
        playlist.splice(index,1);
        if (playlist.length === 0) {
          currentIndex = -1;
          media.pause();
          media.removeAttribute("src");
          media.load();
          stageVideo.removeAttribute("src");
          stageVideo.load();
          document.getElementById("stage").classList.remove("has-video");
          document.getElementById("trackName").textContent = "Your next favorite song";
          document.getElementById("trackArtist").textContent = "No song selected";
          setPlaying(false);
        } else if (index === currentIndex) {
          playPlaylistIndex(Math.min(index,playlist.length-1),!media.paused);
        } else if (index < currentIndex) {
          currentIndex -= 1;
        }
        renderPlaylist();
      };

      playButton.addEventListener("click",async () => {
        if (!media.src) return;
        if (media.paused) {
          try { await media.play(); } catch { showToast("Couldn't play this file."); }
        } else media.pause();
      });
      media.addEventListener("play",() => {
        setPlaying(true);
        if (stageVideo.src) {
          stageVideo.play().catch(() => showToast("The video display couldn't start."));
        }
      });
      media.addEventListener("pause",() => {
        setPlaying(false);
        if (!stageVideo.paused) stageVideo.pause();
      });
      media.addEventListener("loadedmetadata",() => {
        document.getElementById("duration").textContent = formatTime(media.duration);
      });
      media.addEventListener("error",() => {
        document.getElementById("syncStatus").textContent = "Couldn't load this song";
        showToast("The song file couldn't be loaded.");
      });
      media.addEventListener("canplay",() => {
        document.getElementById("syncStatus").textContent = "Ready to sing";
      });
      media.addEventListener("timeupdate",() => {
        document.getElementById("currentTime").textContent = formatTime(media.currentTime);
        if (!isSeeking && Number.isFinite(media.duration) && media.duration > 0) {
          seekBar.value = Math.round(media.currentTime/media.duration*1000);
        }
        if (stageVideo.src && Math.abs(stageVideo.currentTime-media.currentTime) > .25) {
          stageVideo.currentTime = media.currentTime;
        }
      });
      media.addEventListener("ended",() => {
        setPlaying(false);
        const score = Math.floor(Math.random()*26) + 75;
        document.getElementById("scoreValue").textContent = score;
        showToast(`Your karaoke score: ${score}/100`);
        if (currentIndex >= 0 && currentIndex < playlist.length-1) {
          playPlaylistIndex(currentIndex+1,true);
        }
      });
      document.getElementById("clearPlaylist").addEventListener("click",() => {
        playlist = [];
        currentIndex = -1;
        media.pause();
        media.removeAttribute("src");
        media.load();
        stageVideo.removeAttribute("src");
        stageVideo.load();
        document.getElementById("stage").classList.remove("has-video");
        document.getElementById("trackName").textContent = "Your next favorite song";
        document.getElementById("trackArtist").textContent = "No song selected";
        setPlaying(false);
        renderPlaylist();
      });
      seekBar.addEventListener("input",() => { isSeeking = true; });
      seekBar.addEventListener("change",() => {
        if (Number.isFinite(media.duration)) media.currentTime = Number(seekBar.value)/1000*media.duration;
        if (stageVideo.src) stageVideo.currentTime = media.currentTime;
        isSeeking = false;
      });
      volumeBar.addEventListener("input",() => { media.volume = Number(volumeBar.value); });
      media.volume = Number(volumeBar.value);
      document.getElementById("backButton").addEventListener("click",() => {
        if (playlist.length && currentIndex > 0) {
          playPlaylistIndex(currentIndex-1,!media.paused);
        } else if (playlist.length && currentIndex === 0) {
          playPlaylistIndex(playlist.length-1,!media.paused);
        } else {
          media.currentTime = Math.max(0,media.currentTime-10);
        }
      });
      document.getElementById("forwardButton").addEventListener("click",() => {
        if (playlist.length && currentIndex >= 0) {
          playPlaylistIndex((currentIndex+1)%playlist.length,!media.paused);
        } else if (Number.isFinite(media.duration)) {
          media.currentTime = Math.min(media.duration,media.currentTime+10);
        }
      });
      document.getElementById("fullscreenButton").addEventListener("click",async () => {
        try {
          if (!document.fullscreenElement) await document.getElementById("stage").requestFullscreen();
          else await document.exitFullscreen();
        } catch {
          showToast("Fullscreen isn't available here.");
        }
      });
      document.addEventListener("keydown",(event) => {
        if (event.code === "Space" && !event.target.matches("textarea,input,button")) {
          event.preventDefault();
          playButton.click();
        }
      });
      playlist = [
        "Boyz II Men - On Bended Knee (Karaoke Version).mp4",
        "Sisqó - Incomplete (Karaoke Version).mp4",
        "When I Was Your Man - Bruno Mars.mp4"
      ].map((fileName) => ({
        name: fileName.replace(/\.mp4$/i,""),
        url: `./songs/${encodeURIComponent(fileName)}`
      }));
      playPlaylistIndex(0);
    })();
