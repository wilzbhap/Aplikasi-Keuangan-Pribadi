(function () {
  window.Dompetku = window.Dompetku || {};

  // Ilustrasi SVG bergaya 3D clay/pastel modern dengan animasi goyang-goyang
  // (Fallback kreatif sementara Nano Banana image-generator sedang quota 429)
  window.Dompetku.illustrations = {
    avatarWilliam: function () {
      return `
        <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Avatar William Pratama">
          <defs>
            <linearGradient id="avBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#8B8BF5"/>
              <stop offset="100%" stop-color="#5858D6"/>
            </linearGradient>
            <linearGradient id="avShirt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#2D3561"/>
              <stop offset="100%" stop-color="#1E2445"/>
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="60" fill="url(#avBg)"/>
          <circle cx="24" cy="28" r="16" fill="rgba(255,255,255,0.12)"/>
          <circle cx="98" cy="96" r="22" fill="rgba(255,255,255,0.08)"/>
          <!-- Shoulders / Sweater -->
          <path d="M18 118c4-22 20-32 42-32s38 10 42 32z" fill="url(#avShirt)"/>
          <path d="M47 88c5 8 21 8 26 0l-4-6H51z" fill="#F2C8A5"/>
          <path d="M46 88c5 11 23 11 28 0" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.85"/>
          <!-- Neck -->
          <rect x="51" y="72" width="18" height="19" rx="7" fill="#E6B28B"/>
          <!-- Ears -->
          <circle cx="33" cy="54" r="6.5" fill="#EBB994"/>
          <circle cx="87" cy="54" r="6.5" fill="#EBB994"/>
          <!-- Face -->
          <rect x="35" y="29" width="50" height="51" rx="24" fill="#F6CCA9"/>
          <!-- Soft blush -->
          <ellipse cx="44" cy="60" rx="5.5" ry="3" fill="#F0988C" opacity="0.38"/>
          <ellipse cx="76" cy="60" rx="5.5" ry="3" fill="#F0988C" opacity="0.38"/>
          <!-- Hair -->
          <path d="M32 50c-1-20 12-30 29-30 16 0 28 9 27 29-2-9-8-14-16-14-8 0-14 4-22 3-8-1-14 4-18 12z" fill="#23243B"/>
          <path d="M35 39c6-12 21-17 34-13" fill="none" stroke="#42446B" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
          <!-- Eyes -->
          <ellipse cx="48" cy="53" rx="3.4" ry="4" fill="#23243B"/>
          <ellipse cx="72" cy="53" rx="3.4" ry="4" fill="#23243B"/>
          <circle cx="49.2" cy="51.6" r="1.2" fill="#FFFFFF"/>
          <circle cx="73.2" cy="51.6" r="1.2" fill="#FFFFFF"/>
          <!-- Eyebrows -->
          <path d="M42 46c3-2.2 8-2.2 11 0" fill="none" stroke="#23243B" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M67 46c3-2.2 8-2.2 11 0" fill="none" stroke="#23243B" stroke-width="2.6" stroke-linecap="round"/>
          <!-- Nose -->
          <path d="M60 55c-1.5 3.5-1.5 6 1.5 6.5" fill="none" stroke="#D99B72" stroke-width="2" stroke-linecap="round"/>
          <!-- Smile -->
          <path d="M51 66c4.5 5 13.5 5 18 0" fill="none" stroke="#B86B4E" stroke-width="2.8" stroke-linecap="round"/>
        </svg>`;
    },

    piggyBank: function () {
      return `
        <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustrasi celengan tabungan">
          <defs>
            <linearGradient id="pgBody" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#9A9AF7"/>
              <stop offset="100%" stop-color="#5D5CD4"/>
            </linearGradient>
            <linearGradient id="pgCoin" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#FFE47A"/>
              <stop offset="100%" stop-color="#F5A623"/>
            </linearGradient>
          </defs>
          <!-- Shadow -->
          <ellipse cx="60" cy="100" rx="34" ry="7" fill="#6464D9" opacity="0.16"/>
          <!-- Floating Coins -->
          <g class="wiggle-float">
            <circle cx="62" cy="24" r="11" fill="url(#pgCoin)" stroke="#E09112" stroke-width="2"/>
            <text x="62" y="28" text-anchor="middle" font-size="11" font-weight="800" fill="#B86E00">Rp</text>
          </g>
          <circle cx="94" cy="34" r="6.5" fill="url(#pgCoin)" opacity="0.9"/>
          <circle cx="28" cy="40" r="4" fill="#A8A8F8"/>
          <!-- Sparkles -->
          <path d="M84 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#F5A623"/>
          <!-- Ears -->
          <ellipse cx="42" cy="45" rx="9" ry="12" transform="rotate(-18 42 45)" fill="#7A7AE6"/>
          <ellipse cx="43" cy="46" rx="5" ry="7" transform="rotate(-18 43 46)" fill="#B8B8FC"/>
          <!-- Legs -->
          <rect x="38" y="83" width="12" height="16" rx="6" fill="#4E4EC2"/>
          <rect x="68" y="83" width="12" height="16" rx="6" fill="#4E4EC2"/>
          <!-- Tail -->
          <path d="M92 66c8 0 11-10 4-11-6-1-4 8 6 7" fill="none" stroke="#6464D9" stroke-width="4" stroke-linecap="round"/>
          <!-- Main Body -->
          <ellipse cx="61" cy="67" rx="34" ry="26" fill="url(#pgBody)"/>
          <ellipse cx="52" cy="54" rx="16" ry="7" fill="#FFFFFF" opacity="0.22" transform="rotate(-12 52 54)"/>
          <!-- Coin Slot -->
          <rect x="52" y="42" width="19" height="4.5" rx="2.2" fill="#323285"/>
          <!-- Snout -->
          <ellipse cx="29" cy="69" rx="9" ry="11" fill="#7D7DEB"/>
          <ellipse cx="27" cy="67" rx="2" ry="3.2" fill="#3C3C9E"/>
          <ellipse cx="32" cy="67" rx="2" ry="3.2" fill="#3C3C9E"/>
          <!-- Eye -->
          <circle cx="44" cy="61" r="3.4" fill="#1E1F36"/>
          <circle cx="45" cy="60" r="1.2" fill="#FFFFFF"/>
        </svg>`;
    },

    reminderBell: function () {
      return `
        <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustrasi lonceng pengingat">
          <defs>
            <linearGradient id="blBody" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#8C8CF5"/>
              <stop offset="100%" stop-color="#5858D2"/>
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="102" rx="30" ry="6" fill="#6464D9" opacity="0.16"/>
          <!-- Sound Waves -->
          <path d="M22 44c-5 8-5 19 0 27" fill="none" stroke="#9A9AF7" stroke-width="4" stroke-linecap="round"/>
          <path d="M98 44c5 8 5 19 0 27" fill="none" stroke="#9A9AF7" stroke-width="4" stroke-linecap="round"/>
          <!-- Bell Group -->
          <circle cx="60" cy="24" r="6" fill="#5252C6"/>
          <circle cx="60" cy="91" r="10" fill="#F5B041"/>
          <path d="M60 28c-19 0-29 14-29 31v13l-8 10c-2 2.5 0 6 3 6h68c3 0 5-3.5 3-6l-8-10V59c0-17-10-31-29-31z" fill="url(#blBody)"/>
          <path d="M44 49c3-8 8-13 14-14" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.32"/>
          <!-- Notification Dot -->
          <circle cx="84" cy="36" r="12" fill="#FFFFFF"/>
          <circle cx="84" cy="36" r="8.5" fill="#E14B4B"/>
          <!-- Sparkle -->
          <path d="M26 24l1.8 4.2 4.2 1.8-4.2 1.8L26 36l-1.8-4.2L20 30l4.2-1.8z" fill="#F5A623"/>
        </svg>`;
    },

    wallet3d: function () {
      return `
        <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustrasi dompet">
          <defs>
            <linearGradient id="wlFront" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#8A8AF4"/>
              <stop offset="100%" stop-color="#5656CF"/>
            </linearGradient>
            <linearGradient id="wlCash" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#6FE0AA"/>
              <stop offset="100%" stop-color="#22A06B"/>
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="100" rx="38" ry="7" fill="#6464D9" opacity="0.16"/>
          <!-- Banknote peeking out -->
          <rect x="30" y="26" width="56" height="32" rx="7" transform="rotate(-8 58 42)" fill="url(#wlCash)"/>
          <circle cx="58" cy="40" r="8" fill="#FFFFFF" opacity="0.28"/>
          <!-- Gold Coin -->
          <circle cx="88" cy="28" r="10" fill="#FFD659" stroke="#E89D16" stroke-width="2"/>
          <!-- Wallet Back -->
          <rect x="20" y="42" width="78" height="50" rx="14" fill="#4646B5"/>
          <!-- Wallet Front -->
          <rect x="20" y="48" width="78" height="46" rx="14" fill="url(#wlFront)"/>
          <path d="M30 56h42" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.25"/>
          <!-- Clasp -->
          <rect x="70" y="61" width="32" height="20" rx="10" fill="#B7B7FC"/>
          <circle cx="81" cy="71" r="4.5" fill="#FFFFFF"/>
        </svg>`;
    }
  };
})();
