// Who's that? settings
// Fill these two in to switch on accounts, saved scores and leaderboards (see "HOW TO PUT IT ONLINE.txt").
// Leave them empty and the game still works: names and scores are saved on each player's own device.
window.WHOS_THAT = {
  supabaseUrl: '',  // your Project URL, e.g. 'https://abcdefghijklm.supabase.co'
  supabaseKey: '',  // your "anon" / "publishable" public key (safe to share; the database rules protect everything)

  // Unlimited-mode unlock. Daily and Archive are always free. To charge for unlimited:
  //  1. Make a one-off product (e.g. Lemon Squeezy, Ko-fi Shop, Gumroad or a Stripe Payment Link) priced at £2.
  //  2. Set its "after payment" redirect to  https://absolutely-not-eden.github.io/whos-that/#unlock=YOUR-CODE
  //     (and/or show YOUR-CODE in the receipt, so buyers can type it on another device).
  //  3. Put the product's checkout link below and set on: true.
  // key is the SHA-256 of YOUR-CODE in capitals (the code itself is never in the site). See tools/unlock-key.html.
  pay: {on: false, price: '£2', link: '', key: '3c3872fe9872c7534cc8720e61de85fc138651a68ec3d4811513d348ae9f51b4'}
};
