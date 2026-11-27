/* ============================================================================
   AUTUMN MEMORIES — CONTENT & CONFIGURATION
   ----------------------------------------------------------------------------
   This is the only file you need to edit to personalize the site.
   1) The love letter      -> AUTUMN.letter
   2) The gallery & photos -> AUTUMN.gallery
   3) The final message    -> AUTUMN.finale
   4) The music playlist   -> AUTUMN.music.tracks   (see notes there)
   ========================================================================== */

window.AUTUMN = {

  /* --------------------------------------------------------------------------
     1. THE LOVE LETTER
     The letter is typed out one character at a time when the envelope opens.
     'paragraphs' is an array — add or remove strings freely.
     ------------------------------------------------------------------------ */
  letter: {
    greeting: "My dearest,",
    paragraphs: [
      "Hello there မီးးရေ ဘာမှတော့ မဟုတ်ပါဘူး ဒီတိုင်း မီး ကို ဒူးရင်းသီ လာကျွေးတာ XD. ပထမ အနေနဲ့ တောင်းပန်ခြင်လို့ပါ။ မီးပုံ ကို ခွင့်ပြုချက်မရှိဘဲယူသုံးလိုက်လို့ ။ playlist ကိုလည်း မီးရဲ့ အကြိုက်ဆုံး ဖြစ်မယ်ထင်တဲ့ သီချင်းလေးတွေထဲက ထည့်ထားတယ် နောက်တခုက မီးပျင်းရင် နားထောင်လို့ရအောင်မျိုးပေါ့ ပြီးတော့ သီချင်းနားထောင်ရင်းပုံလေတွေ ကြည့်လို့ရသေးတယ်။ မိုက်မယ်ထင်လို့ပါ။",
    ],
    signature: "Have a good day, enjoyyyy,",
    ps: "P.S. Press play, take your time, and stay a while."
  },

  /* --------------------------------------------------------------------------
     2. THE MEMORY GALLERY
     Replace a photo by dropping a new image into assets/images/ and changing
     'src' below. JPG, PNG and WebP all work; WebP/AVIF are best for mobile.

       { src: 'assets/images/your-photo.webp',
         alt: 'Describe the photo for screen readers',
         caption: 'Short handwritten caption',
         width: 900, height: 600 }   // optional, helps reserve space

     The cards crop to a 4:5 frame; the lightbox shows the full photo.
     ------------------------------------------------------------------------ */
  gallery: [
    {
      src: "assets/images/angle.webp",
      alt: "The Angel",
      caption: "Omgggg Angel is real နှုတ်ခမ်းမွှေး နဲ့ XD.",
      width: 800, height: 800
    },
    {
      src: "assets/images/unicorn.gif",
      alt: "Two cups of tea on a wooden table beside a rainy autumn window",
      caption: "IDk I think you like unicorns..sooo i put a unicorn in here for you.",
      width: 498, height: 362
    },
    {
      src: "assets/images/cas.jpg",
      alt: "A handwritten letter with a maple leaf and a fountain pen in candlelight",
      caption: "You shared with me what is real music .",
      width: 800, height: 800
    },
    {
      src: "assets/images/icecream.gif",
      alt: "Two silhouettes under a warm street lamp on a rain-wet autumn street",
      caption: "Is that youuuuuuu? XD.",
      width: 720, height: 900
    },
    {
      src: "assets/images/threangelthings.jpg",
      alt: "Golden maple leaves drifting through warm sunset light",
      caption: "AN angel make angel things.",
      width: 720, height: 900
    },
    {
      src: "assets/images/Durian.gif",
      alt: "A wooden bench with a blanket and books beneath a golden maple tree",
      caption: "ကဲ စာတွေ‌‌‌‌ရော ပုံတွေရော ကြည့် ပြီးပြီဆိုတော့ ဒူးရင်းသီလေး စားလိုက်ပါအုံး.",
      width: 900, height: 600
    }
  ],

  /* --------------------------------------------------------------------------
     3. THE FINAL SURPRISE
     ------------------------------------------------------------------------ */
  finale: {
    title: ".",
    message: "In a world there are many seasons,But autumn is the most beautiful season of all. Cuz autumn's an angel.",
    signature: "Don't worry, I will always be here for you and you are safe with my အသုပ်",
    footer: "for you, always"
  },

  /* --------------------------------------------------------------------------
     4. THE MUSIC PLAYLIST
     --------------------------------------------------------------------------
     HOW TO ADD YOUR OWN SONGS
       1. Put your MP3 files inside the assets/music/ folder.
       2. Add one object per song to the `tracks` array below:

            {
              title: "Your song title",
              artist: "Artist name",
              src: "assets/music/your-song.mp3",
              cover: "assets/images/album-art.webp",
              duration: 214        // optional, in seconds
            }

       3. Save and refresh. That's it.

     Notes
       • Only the song you press play on is downloaded (preload="none").
         Adding many songs does not slow down the page.
       • One HTML5 Audio element is reused, so only one song ever plays.
       • On error (missing/unsupported file) the player shows a friendly
         message instead of breaking. Double-check the file name and path.
       • 'cover' is optional. Reusing one album image keeps the page light;
         every track here shares the same original artwork.
       • 'duration' is optional. If omitted, the player shows the real
         duration as soon as the track is loaded.
       • Playback never starts automatically — it always waits for a tap.
       • Please only use music you own or have permission to use. The three
         demo tracks included are original, locally synthesized ambience.
     ------------------------------------------------------------------------ */
  music: {
    tracks: [
      {
        title: "Sunsetz",
        artist: "CAS",
        src: "assets/music/Sunsetz.m4a",
        cover: "assets/images/casbg.jpg",
        duration: 96
      },
      {
        title: "Truly",
        artist: "CAS",
        src: "assets/music/Truly.m4a",
        cover: "assets/images/casbg.jpg",
        duration: 90
      },
      {
        title: "Lies in the Eyes of Love",
        artist: "part time",
        src: "assets/music/Lies in the Eyes of Love.m4a",
        cover: "assets/images/parttimebg.jpg",
        duration: 100
      }
    ],
    ambience: {
      src: "assets/sounds/leaf-ambience.mp3"
    }
  }
};
