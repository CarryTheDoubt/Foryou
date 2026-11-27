/* ============================================================================
   AUDIO ENGINE
   One HTML5 Audio element is reused for music, so only one song ever plays.
   Files are loaded on demand (preload="none") — the page downloads no audio
   until someone presses play. Nothing autoplays.
   ========================================================================== */
(function () {
  "use strict";

  var config = (window.AUTUMN && window.AUTUMN.music) || {};
  var tracks = Array.isArray(config.tracks) ? config.tracks.slice() : [];
  var total = tracks.length;
  var listeners = new Set();

  var audio = new Audio();
  audio.preload = "none";

  var index = 0;
  var playing = false;
  var loading = false;
  var masterMuted = false;
  var musicVolume = 0.7;
  var ambienceVolume = 0.35;
  var ambienceOn = false;
  var ambience = null;
  var message = "";
  var durations = new Map();

  audio.volume = musicVolume;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function currentTrack() {
    return tracks[index] || null;
  }

  function actualDuration() {
    return Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
  }

  function durationOf(i) {
    if (durations.has(i)) return durations.get(i);
    var configured = tracks[i] && tracks[i].duration;
    return typeof configured === "number" && configured > 0 ? configured : 0;
  }

  function snapshot() {
    return {
      index: index,
      track: currentTrack(),
      playing: playing,
      loading: loading,
      masterMuted: masterMuted,
      musicVolume: musicVolume,
      ambienceVolume: ambienceVolume,
      ambienceOn: ambienceOn,
      message: message,
      currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
      duration: actualDuration() || durationOf(index)
    };
  }

  function emit(type) {
    var state = snapshot();
    listeners.forEach(function (fn) {
      try {
        fn(state, type || "state");
      } catch (err) {
        // One faulty subscriber must not break playback.
        console.error(err);
      }
    });
  }

  function failureMessage() {
    var track = currentTrack();
    return track
      ? "Couldn't play \u201C" + track.title + "\u201D. Make sure the MP3 is in assets/music/ and the path in js/config.js is correct."
      : "No songs are configured yet. Add one in js/config.js.";
  }

  audio.addEventListener("loadedmetadata", function () {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      durations.set(index, audio.duration);
    }
    loading = false;
    emit("meta");
  });

  audio.addEventListener("play", function () {
    playing = true;
    message = "";
    emit("play");
  });

  audio.addEventListener("playing", function () {
    playing = true;
    loading = false;
    emit("playing");
  });

  audio.addEventListener("pause", function () {
    playing = false;
    loading = false;
    emit("pause");
  });

  audio.addEventListener("waiting", function () {
    loading = true;
    emit("loading");
  });

  audio.addEventListener("canplay", function () {
    loading = false;
    emit("canplay");
  });

  audio.addEventListener("timeupdate", function () {
    emit("time");
  });

  audio.addEventListener("durationchange", function () {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      durations.set(index, audio.duration);
    }
    emit("meta");
  });

  audio.addEventListener("ended", function () {
    playing = false;
    if (total === 0) {
      emit("ended");
      return;
    }
    if (total === 1) {
      audio.currentTime = 0;
      playIndex(0, true);
      return;
    }
    playIndex(index + 1, true);
  });

  audio.addEventListener("error", function () {
    playing = false;
    loading = false;
    message = failureMessage();
    emit("error");
  });

  /* --------------------------------------------------------------------------
     Playback
     ------------------------------------------------------------------------ */
  function requestPlay() {
    loading = true;
    var promise = audio.play();
    if (promise && typeof promise.catch === "function") {
      promise.catch(function (err) {
        loading = false;
        if (err && err.name === "NotAllowedError") {
          message = "Tap play once more to let the music in.";
        } else if (!message) {
          message = failureMessage();
        }
        emit("error");
      });
    }
    emit("state");
  }

  function playIndex(i, autoplay) {
    if (!total) {
      message = failureMessage();
      emit("error");
      return;
    }
    var next = ((i % total) + total) % total;
    var changed = next !== index || !audio.getAttribute("src");

    if (changed) {
      index = next;
      message = "";
      loading = true;
      audio.src = tracks[index].src;
      audio.load();
      updateMediaMetadata();
      emit("track");
    }

    if (autoplay !== false) requestPlay();
  }

  function togglePlay() {
    if (!total) {
      message = failureMessage();
      emit("error");
      return;
    }
    if (audio.getAttribute("src") && !audio.paused) {
      audio.pause();
      return;
    }
    if (!audio.getAttribute("src")) {
      playIndex(index, true);
      return;
    }
    requestPlay();
  }

  function next() {
    if (!total) return;
    if (total === 1) {
      audio.currentTime = 0;
      requestPlay();
      return;
    }
    playIndex(index + 1, true);
  }

  function prev() {
    if (!total) return;
    if (Number.isFinite(audio.currentTime) && audio.currentTime > 3) {
      audio.currentTime = 0;
      emit("time");
      return;
    }
    if (total === 1) {
      audio.currentTime = 0;
      emit("time");
      return;
    }
    playIndex(index - 1, true);
  }

  function seekTo(seconds) {
    var duration = actualDuration();
    if (!duration) return;
    audio.currentTime = clamp(seconds, 0, Math.max(0, duration - 0.05));
    emit("time");
  }

  /* --------------------------------------------------------------------------
     Volume & mute
     ------------------------------------------------------------------------ */
  function setMusicVolume(value) {
    musicVolume = clamp(Number(value) || 0, 0, 1);
    audio.volume = musicVolume;
    emit("volume");
  }

  function setAmbienceVolume(value) {
    ambienceVolume = clamp(Number(value) || 0, 0, 1);
    if (ambience) ambience.volume = ambienceVolume;
    emit("volume");
  }

  function setMasterMuted(value) {
    masterMuted = Boolean(value);
    audio.muted = masterMuted;
    if (ambience) ambience.muted = masterMuted;
    emit("mute");
  }

  function toggleMasterMuted() {
    setMasterMuted(!masterMuted);
  }

  /* --------------------------------------------------------------------------
     Leaf-rustle ambience (created lazily on first use)
     ------------------------------------------------------------------------ */
  function ensureAmbience() {
    if (ambience) return ambience;
    var src = (config.ambience && config.ambience.src) || "assets/sounds/leaf-ambience.mp3";
    ambience = new Audio();
    ambience.preload = "none";
    ambience.loop = true;
    ambience.src = src;
    ambience.volume = ambienceVolume;
    ambience.muted = masterMuted;
    ambience.addEventListener("error", function () {
      ambienceOn = false;
      message = "The leaf-rustle ambience couldn't load. Check assets/sounds/leaf-ambience.mp3.";
      emit("ambience");
    });
    return ambience;
  }

  function setAmbience(on) {
    var el = ensureAmbience();
    if (on) {
      if (!el.getAttribute("src")) {
        el.src = (config.ambience && config.ambience.src) || "assets/sounds/leaf-ambience.mp3";
      }
      el.volume = ambienceVolume;
      el.muted = masterMuted;
      ambienceOn = true;
      var promise = el.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(function (err) {
          if (err && err.name !== "AbortError") {
            ambienceOn = false;
            message = "The leaf-rustle ambience couldn't play. Check assets/sounds/leaf-ambience.mp3.";
            emit("ambience");
          }
        });
      }
      emit("ambience");
    } else {
      el.pause();
      ambienceOn = false;
      emit("ambience");
    }
  }

  function toggleAmbience() {
    setAmbience(!ambienceOn);
  }

  /* --------------------------------------------------------------------------
     Lock-screen / headset controls (progressive enhancement)
     ------------------------------------------------------------------------ */
  function updateMediaMetadata() {
    if (!("mediaSession" in navigator)) return;
    var track = currentTrack();
    if (!track) return;
    try {
      var cover = track.cover || "assets/images/album-art.webp";
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist || "",
        album: "Letters from October",
        artwork: [{ src: new URL(cover, location.href).href, sizes: "560x560", type: "image/webp" }]
      });
    } catch (err) {
      /* Media Session is optional. */
    }
  }

  function setupMediaSession() {
    if (!("mediaSession" in navigator)) return;
    var actions = {
      play: function () { requestPlay(); },
      pause: function () { audio.pause(); },
      previoustrack: prev,
      nexttrack: next
    };
    Object.keys(actions).forEach(function (action) {
      try {
        navigator.mediaSession.setActionHandler(action, actions[action]);
      } catch (err) {
        /* Some actions are unsupported on some browsers. */
      }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    fn(snapshot(), "init");
    return function () { listeners.delete(fn); };
  }

  if (!total) {
    message = "No songs are configured yet. Add one in js/config.js.";
  }

  setupMediaSession();
  updateMediaMetadata();

  window.AutumnAudio = {
    tracks: tracks,
    subscribe: subscribe,
    getState: snapshot,
    playIndex: playIndex,
    togglePlay: togglePlay,
    next: next,
    prev: prev,
    seekTo: seekTo,
    setMusicVolume: setMusicVolume,
    setAmbienceVolume: setAmbienceVolume,
    setMasterMuted: setMasterMuted,
    toggleMasterMuted: toggleMasterMuted,
    setAmbience: setAmbience,
    toggleAmbience: toggleAmbience,
    isMasterMuted: function () { return masterMuted; },
    durationOf: durationOf
  };
})();
