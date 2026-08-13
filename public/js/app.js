function getCurrentSeconds() {
  return Math.round(new Date().getTime() / 1000.0);
}

function stripSpaces(str) {
  return str.replace(/\s/g, '');
}

function truncateTo(str, digits) {
  if (str.length <= digits) {
    return str;
  }

  return str.slice(-digits);
}

function parseURLSearch(search) {
  const queryParams = search.substr(1).split('&').reduce(function (q, query) {
    const chunks = query.split('=');
    const key = chunks[0];
    let value = decodeURIComponent(chunks[1]);
    value = isNaN(Number(value)) ? value : Number(value);
    return (q[key] = value, q);
  }, {});

  return queryParams;
}

const app = Vue.createApp({
  data() {
    return {
      secret_key: 'XXXXXSAMPLEXXXXX',
      nickname: 'user@sample.com',
      uri: 'otpauth://',
      digits: 6,
      period: 30,
      algorithm: 'SHA1',
      updatingIn: 30,
      token: null,
      prev_token: null,
      next_token: null,
      clipboardButton: null,
      toastTimeout: null,
    };
  },

  mounted: function () {
    this.getKeyFromUrl();
    this.getQueryParameters()
    this.update();

    this.intervalHandle = setInterval(this.update, 1000);

    this.clipboardButton = new ClipboardJS('#clipboard-button');
    this.clipboardButton.on('success', () => {
      this.showToast('OTP copied to clipboard', 'success');
    });
    this.clipboardButton.on('error', () => {
      this.showToast('Unable to copy OTP', 'error');
    });
    this.setCopyrightYear();
  },

  destroyed: function () {
    clearInterval(this.intervalHandle);
  },

  computed: {
    totp: function () {
      return new OTPAuth.TOTP({
        algorithm: this.algorithm,
        digits: this.digits,
        period: this.period,
        secret: OTPAuth.Secret.fromBase32(stripSpaces(this.secret_key)),
      });
    }
  },

  methods: {
    update: function () {
      
      this.updatingIn = this.period - (getCurrentSeconds() % this.period);

      this.totp.timestamp = Date.now();
      this.token = truncateTo(this.totp.generate(), this.digits);
      
      this.totp.timestamp = Date.now() - this.period * 1000;
      this.prev_token = truncateTo(this.totp.generate(), this.period);
      
      this.totp.timestamp = Date.now() + this.period * 1000;
      this.next_token = truncateTo(this.totp.generate(), this.period);

      this.uri = 'otpauth://totp/' + encodeURIComponent(this.nickname) + '?secret=' + this.secret_key;
      document.getElementById("qr").innerHTML = "";
      var qrcode = new QRCode(document.getElementById("qr"), this.uri);
    },
    showToast: function (message, type) {
      const toast = document.getElementById('toast');
      const toastMessage = document.getElementById('toast-message');
      const successIcon = document.getElementById('toast-icon-success');
      const errorIcon = document.getElementById('toast-icon-error');
      if (!toast || !toastMessage) {
        return;
      }

      const isError = type === 'error';
      toast.classList.toggle('is-error', isError);
      toastMessage.textContent = message;

      if (successIcon) {
        successIcon.hidden = isError;
      }
      if (errorIcon) {
        errorIcon.hidden = !isError;
      }

      toast.classList.add('is-visible');

      if (this.toastTimeout) {
        clearTimeout(this.toastTimeout);
      }

      this.toastTimeout = setTimeout(() => {
        toast.classList.remove('is-visible');
      }, 2200);
    },
    setCopyrightYear: function () {
      const yearEl = document.getElementById('copyright-year');
      if (yearEl) {
        yearEl.textContent = new Date().getFullYear();
      }
    },

    getKeyFromUrl: function () {
      const key = document.location.hash.replace(/[#\/]+/, '');

      if (key.length > 0) {
        this.secret_key = key;
      }
    },
    getQueryParameters: function () {
      const queryParams = parseURLSearch(window.location.search);

      if (queryParams.key) {
        this.secret_key = queryParams.key;
      }

      if (queryParams.digits) {
        this.digits = queryParams.digits;
      }

      if (queryParams.period) {
        this.period = queryParams.period;
      }

      if (queryParams.algorithm) {
        this.algorithm = queryParams.algorithm;
      }
    }
  }
});

app.mount('#app');
