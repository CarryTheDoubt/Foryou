/* ============================================================================
   MUSIC PLAYER UI
   Binds the markup to the audio engine. Progress is painted with a composited
   transform (no layout thrash); the native range input sits on top for touch.
   ========================================================================== */
(function () {
  "use strict";

  var engine = window.AutumnAudio;
  var player = document.getElementById("player");
  if (!engine || !player) return;

  var DEFAULT_COVER = "assets/images/album-art.webp";

  var els = {
    player: player,
    cover: document.getElementById("coverArt"),
    title: document.getElementById("trackTitle"),
    artist: document.getElementById("trackArtist"),
    playBtn: document.getElementById("playBtn"),
    prevBtn: document.getElementById("prevBtn"),
    nextBtn: document.getElementById("nextBtn"),
    muteBtn: document.getElementById("muteBtn"),
    volume: document.getElementById("volume"),
    seekWrap: document.getElementById("seekWrap"),
    seek: document.getElementById("seek"),
    currentTime: document.getElementById("currentTime"),
    duration: document.getElementById("duration"),
    playlist: document.getElementById("playlist"),
    playlistCount: document.getElementById("playlistCount"),
    status: document.getElementById("playerStatus"),
    ambienceToggle: document.getElementById("ambienceToggle"),
    ambienceVolume: document.getElementById("ambienceVolume")
  };

  var seeking = false;
  var lastCommit = 0;
  var paintedIndex = -1;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "--:--";
    var total = Math.floor(seconds);
    var m = Math.floor(total / 60);
    var s = total % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function paintRange(input) {
    var min = Number(input.min) || 0;
    var max = Number(input.max) || 100;
    var value = Number(input.value) || 0;
    var pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
    input.style.setProperty("--p", pct + "%");
  }

  function durationOf(index) {
    return engine.durationOf(index) || 0;
  }

  /* --------------------------------------------------------------------------
     Playlist
     ------------------------------------------------------------------------ */
  function buildPlaylist() {
    els.playlist.textContent = "";
    if (!engine.tracks.length) {
      var empty = make("li", "playlist__empty", "No songs yet — add an MP3 in js/config.js.");
      els.playlist.appendChild(empty);
      els.playlistCount.textContent = "No songs";
      els.playBtn.disabled = true;
      els.prevBtn.disabled = true;
      els.nextBtn.disabled = true;
      return;
    }

    var frag = document.createDocumentFragment();
    engine.tracks.forEach(function (track, i) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "track";
      btn.dataset.index = String(i);
      btn.setAttribute("aria-label", "Play " + track.title + (track.artist ? " by " + track.artist : ""));

      var cover = document.createElement("img");
      cover.className = "track__cover";
      cover.src = track.cover || DEFAULT_COVER;
      cover.alt = "";
      cover.width = 44;
      cover.height = 44;
      cover.loading = "lazy";
      cover.decoding = "async";

      var meta = make("span", "track__meta");
      meta.appendChild(make("span", "track__name", track.title));
      meta.appendChild(make("span", "track__artist", track.artist || "Unknown artist"));

      btn.appendChild(make("span", "track__index", String(i + 1).padStart(2, "0")));
      btn.appendChild(cover);
      btn.appendChild(meta);
      btn.appendChild(make("span", "track__time", durationOf(i) ? formatTime(durationOf(i)) : "--:--"));

      btn.addEventListener("click", function () {
        var state = engine.getState();
        if (i === state.index) {
          engine.togglePlay();
        } else {
          engine.playIndex(i, true);
        }
      });

      li.appendChild(btn);
      frag.appendChild(li);
    });

    els.playlist.appendChild(frag);
    els.playlistCount.textContent = engine.tracks.length + (engine.tracks.length === 1 ? " song" : " songs");
  }

  function markActiveTrack(index) {
    var buttons = els.playlist.querySelectorAll(".track");
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var active = Number(btn.dataset.index) === index;
      btn.classList.toggle("is-active", active);
      if (active) {
        btn.setAttribute("aria-current", "true");
      } else {
        btn.removeAttribute("aria-current");
      }
      var time = btn.querySelector(".track__time");
      if (time) {
        var d = durationOf(Number(btn.dataset.index));
        time.textContent = d ? formatTime(d) : "--:--";
      }
    }
    paintedIndex = index;
  }

  /* --------------------------------------------------------------------------
     Visual state
     ------------------------------------------------------------------------ */
  function paintProgress(state) {
    if (seeking) return;
    var duration = state.duration || durationOf(state.index);
    var pct = duration > 0 ? Math.min(1, Math.max(0, state.currentTime / duration)) : 0;
    els.seekWrap.style.setProperty("--p", String(pct));
    els.seek.value = String(Math.round(pct * 1000));
    els.seek.setAttribute(
      "aria-valuetext",
      duration ? formatTime(state.currentTime) + " of " + formatTime(duration) : "Loading"
    );
    els.currentTime.textContent = formatTime(state.currentTime);
    els.duration.textContent = duration ? formatTime(duration) : "--:--";
  }

  function render(state, type) {
    if (!state.track) {
      els.status.textContent = state.message || "";
      return;
    }

    if (type === "track" || state.index !== paintedIndex) {
      els.cover.src = state.track.cover || DEFAULT_COVER;
      els.cover.alt = "Cover art for " + state.track.title;
      els.title.textContent = state.track.title;
      els.artist.textContent = state.track.artist || "Unknown artist";
      markActiveTrack(state.index);
    } else if (type === "meta" || type === "init") {
      var activeTime = els.playlist.querySelector('.track[data-index="' + state.index + '"] .track__time');
      var d = durationOf(state.index);
      if (activeTime) activeTime.textContent = d ? formatTime(d) : "--:--";
    }

    els.player.classList.toggle("is-playing", state.playing);
    els.playBtn.classList.toggle("is-playing", state.playing);
    els.playBtn.setAttribute("aria-label", state.playing ? "Pause" : "Play");

    els.muteBtn.classList.toggle("is-muted", state.masterMuted);
    els.muteBtn.setAttribute("aria-pressed", String(state.masterMuted));
    els.muteBtn.setAttribute("aria-label", state.masterMuted ? "Unmute all sound" : "Mute all sound");

    els.ambienceToggle.setAttribute("aria-checked", String(state.ambienceOn));
    els.ambienceToggle.closest(".ambience").classList.toggle("is-on", state.ambienceOn);

    if (type !== "volume") {
      // Keep sliders in sync if volume is changed elsewhere.
      var musicPct = Math.round(state.musicVolume * 100);
      if (document.activeElement !== els.volume) {
        els.volume.value = String(musicPct);
        paintRange(els.volume);
      }
      var ambPct = Math.round(state.ambienceVolume * 100);
      if (document.activeElement !== els.ambienceVolume) {
        els.ambienceVolume.value = String(ambPct);
        paintRange(els.ambienceVolume);
      }
    }

    els.status.textContent = state.message || (state.loading ? "Finding the song…" : "");
    els.status.classList.toggle("is-error", Boolean(state.message));

    paintProgress(state);
  }

  /* --------------------------------------------------------------------------
     Controls
     ------------------------------------------------------------------------ */
  els.playBtn.addEventListener("click", function () {
    engine.togglePlay();
  });
  els.prevBtn.addEventListener("click", function () {
    engine.prev();
  });
  els.nextBtn.addEventListener("click", function () {
    engine.next();
  });
  els.muteBtn.addEventListener("click", function () {
    engine.toggleMasterMuted();
  });

  els.volume.addEventListener("input", function () {
    paintRange(els.volume);
    engine.setMusicVolume(Number(els.volume.value) / 100);
  });

  els.ambienceToggle.addEventListener("click", function () {
    engine.toggleAmbience();
  });

  els.ambienceVolume.addEventListener("input", function () {
    paintRange(els.ambienceVolume);
    engine.setAmbienceVolume(Number(els.ambienceVolume.value) / 100);
  });

  /* Seeking: preview immediately, commit gently, paint smoothly. */
  function seekDuration() {
    var state = engine.getState();
    return state.duration || durationOf(state.index);
  }

  function commitSeek(pct, force) {
    var duration = seekDuration();
    if (!duration) return;
    var now = performance.now();
    if (!force && now - lastCommit < 120) return;
    lastCommit = now;
    engine.seekTo(pct * duration);
  }

  els.seek.addEventListener("pointerdown", function () {
    seeking = true;
    els.seekWrap.classList.add("is-seeking");
  });

  els.seek.addEventListener("input", function () {
    seeking = true;
    els.seekWrap.classList.add("is-seeking");
    var pct = Number(els.seek.value) / 1000;
    var duration = seekDuration();
    els.seekWrap.style.setProperty("--p", String(pct));
    els.currentTime.textContent = formatTime(pct * duration);
    commitSeek(pct, false);
  });

  function finishSeeking() {
    if (!seeking) return;
    seeking = false;
    els.seekWrap.classList.remove("is-seeking");
    commitSeek(Number(els.seek.value) / 1000, true);
    paintProgress(engine.getState());
  }

  els.seek.addEventListener("change", finishSeeking);
  els.seek.addEventListener("keyup", finishSeeking);
  els.seek.addEventListener("blur", finishSeeking);
  window.addEventListener("pointerup", finishSeeking);
  window.addEventListener("pointercancel", finishSeeking);

  /* --------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  buildPlaylist();
  paintRange(els.volume);
  paintRange(els.ambienceVolume);

  engine.subscribe(render);
})();
