/* ==========================================================================
   Sumit Gifts — Login, Sign-Up (Gmail + 6-Digit OTP) & Forgot Password
   ========================================================================== */

(function (global) {
  'use strict';

  var SB = global.SUMIT_SUPABASE;

  function showAlert(el, type, message) {
    if (!el) return;
    el.className = 'auth-alert is-visible auth-alert--' + type;
    el.textContent = message;
  }

  function clearAlert(el) {
    if (!el) return;
    el.className = 'auth-alert';
    el.textContent = '';
  }

  function setBusy(btn, busy, busyLabel, defaultLabel) {
    if (!btn) return;
    btn.disabled = busy;
    btn.textContent = busy ? busyLabel : defaultLabel;
  }

  function startCooldown(btn, seconds) {
    if (!btn) return;
    var left = seconds;
    btn.disabled = true;
    btn.textContent = 'Resend OTP (' + left + 's)';
    var timer = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearInterval(timer);
        btn.disabled = false;
        btn.textContent = 'Resend 6-Digit OTP';
      } else {
        btn.textContent = 'Resend OTP (' + left + 's)';
      }
    }, 1000);
  }

  function ensureConfigured(alertEl) {
    if (!SB || !SB.isConfigured || !SB.client) {
      showAlert(
        alertEl,
        'error',
        'Supabase is not configured yet. Add your Project URL and Anon Key in js/supabase-config.js.'
      );
      return false;
    }
    return true;
  }

  /* ------------------------------------------------------------------------
     USER LOGIN PAGE (login.html)
     ------------------------------------------------------------------------ */
  function initLogin() {
    var form = document.getElementById('login-form');
    if (!form) return;

    var emailInput = document.getElementById('login-email');
    var passInput = document.getElementById('login-password');
    var submitBtn = document.getElementById('login-submit');
    var alertEl = document.getElementById('auth-alert');

    if (SB && SB.isConfigured) {
      SB.getUser().then(function (user) {
        if (!user) return;
        var params = new URLSearchParams(global.location.search);
        global.location.href = params.get('next') || 'index.html';
      });
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearAlert(alertEl);
      if (!ensureConfigured(alertEl)) return;

      var email = (emailInput.value || '').trim().toLowerCase();
      var password = passInput.value || '';

      if (!email || !password) {
        showAlert(alertEl, 'error', 'Please enter both your email and password.');
        return;
      }

      setBusy(submitBtn, true, 'Signing in...', 'Login as User');
      try {
        var res = await SB.client.auth.signInWithPassword({
          email: email,
          password: password
        });

        if (res.error) {
          showAlert(alertEl, 'error', res.error.message || 'Invalid email or password.');
          setBusy(submitBtn, false, '', 'Login as User');
          return;
        }

        var params = new URLSearchParams(global.location.search);
        global.location.href = params.get('next') || 'index.html';
      } catch (err) {
        showAlert(alertEl, 'error', err.message || 'Unable to sign in right now.');
        setBusy(submitBtn, false, '', 'Login as User');
      }
    });
  }

  /* ------------------------------------------------------------------------
     ADMIN LOGIN PAGE (admin-login.html -> redirects to admin/)
     ------------------------------------------------------------------------ */
  function initAdminLogin() {
    var form = document.getElementById('admin-login-form');
    if (!form) return;

    var ADMIN_EMAIL = 'chiragbhatiaflp@gmail.com';
    var emailInput = document.getElementById('admin-email');
    var passInput = document.getElementById('admin-password');
    var submitBtn = document.getElementById('admin-login-submit');
    var alertEl = document.getElementById('auth-alert');

    if (SB && SB.isConfigured) {
      SB.getProfile().then(function (profile) {
        if (profile && profile.role === 'admin') {
          global.location.href = 'admin/';
        }
      });
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearAlert(alertEl);
      if (!ensureConfigured(alertEl)) return;

      var email = (emailInput.value || '').trim().toLowerCase();
      var password = passInput.value || '';

      if (!email || !password) {
        showAlert(alertEl, 'error', 'Please enter your admin email and password.');
        return;
      }

      if (email !== ADMIN_EMAIL) {
        showAlert(alertEl, 'error', 'Only ' + ADMIN_EMAIL + ' is authorized for Admin Login.');
        return;
      }

      setBusy(submitBtn, true, 'Verifying admin...', 'Open Admin Portal');
      try {
        var res = await SB.client.auth.signInWithPassword({
          email: email,
          password: password
        });

        if (res.error) {
          showAlert(alertEl, 'error', res.error.message || 'Invalid admin email or password.');
          setBusy(submitBtn, false, '', 'Open Admin Portal');
          return;
        }

        var profile = await SB.getProfile();
        if (!profile || profile.role !== 'admin') {
          await SB.client.auth.signOut();
          showAlert(alertEl, 'error', 'This account does not have admin role in Supabase.');
          setBusy(submitBtn, false, '', 'Open Admin Portal');
          return;
        }

        global.location.href = 'admin/';
      } catch (err) {
        showAlert(alertEl, 'error', err.message || 'Unable to sign in right now.');
        setBusy(submitBtn, false, '', 'Open Admin Portal');
      }
    });
  }

  /* ------------------------------------------------------------------------
     SIGN-UP PAGE (Gmail + Password + Confirm Password + 6-Digit Email OTP)
     ------------------------------------------------------------------------ */
  function initSignup() {
    var step1 = document.getElementById('signup-step-1');
    var step2 = document.getElementById('signup-step-2');
    if (!step1 || !step2) return;

    var form1 = document.getElementById('signup-form');
    var form2 = document.getElementById('otp-form');
    var emailInput = document.getElementById('signup-email');
    var passInput = document.getElementById('signup-password');
    var confirmInput = document.getElementById('signup-confirm');
    var otpInput = document.getElementById('signup-otp');
    var otpEmailLabel = document.getElementById('otp-email-label');
    var submitBtn = document.getElementById('signup-submit');
    var verifyBtn = document.getElementById('otp-verify-btn');
    var resendBtn = document.getElementById('otp-resend-btn');
    var changeEmailBtn = document.getElementById('otp-change-email');
    var alertEl = document.getElementById('auth-alert');

    var pendingEmail = '';

    form1.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearAlert(alertEl);
      if (!ensureConfigured(alertEl)) return;

      var email = (emailInput.value || '').trim().toLowerCase();
      var password = passInput.value || '';
      var confirm = confirmInput.value || '';

      if (!SB.isValidGmail(email)) {
        showAlert(alertEl, 'error', 'Please use a valid Gmail address (ending in @gmail.com).');
        return;
      }
      if (password.length < 6) {
        showAlert(alertEl, 'error', 'Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirm) {
        showAlert(alertEl, 'error', 'Passwords do not match. Please check and try again.');
        return;
      }

      setBusy(submitBtn, true, 'Sending OTP...', 'Create Account & Send OTP');
      try {
        var res = await SB.client.auth.signUp({
          email: email,
          password: password
        });

        if (res.error) {
          showAlert(alertEl, 'error', res.error.message || 'Could not create account.');
          setBusy(submitBtn, false, '', 'Create Account & Send OTP');
          return;
        }

        // Note: If email already exists & confirmed, Supabase returns identities: []
        if (res.data && res.data.user && Array.isArray(res.data.user.identities) && res.data.user.identities.length === 0) {
          showAlert(alertEl, 'error', 'An account with this Gmail already exists. Please log in instead.');
          setBusy(submitBtn, false, '', 'Create Account & Send OTP');
          return;
        }

        pendingEmail = email;
        if (otpEmailLabel) otpEmailLabel.textContent = pendingEmail;
        step1.hidden = true;
        step2.hidden = false;
        showAlert(alertEl, 'info', 'We sent a 6-digit verification code to ' + pendingEmail + '. Enter it below.');
        startCooldown(resendBtn, 60);
        if (otpInput) otpInput.focus();
      } catch (err) {
        showAlert(alertEl, 'error', err.message || 'Sign-up failed. Please try again.');
      } finally {
        setBusy(submitBtn, false, '', 'Create Account & Send OTP');
      }
    });

    form2.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearAlert(alertEl);
      if (!ensureConfigured(alertEl)) return;

      var token = (otpInput.value || '').replace(/\D/g, '');
      if (token.length !== 6) {
        showAlert(alertEl, 'error', 'Please enter the exact 6-digit OTP from your email.');
        return;
      }

      setBusy(verifyBtn, true, 'Verifying...', 'Verify 6-Digit OTP');
      try {
        var res = await SB.client.auth.verifyOtp({
          email: pendingEmail,
          token: token,
          type: 'signup'
        });

        if (res.error) {
          showAlert(alertEl, 'error', res.error.message || 'Invalid or expired OTP. Please try again.');
          setBusy(verifyBtn, false, '', 'Verify 6-Digit OTP');
          return;
        }

        showAlert(alertEl, 'success', 'Email verified! Redirecting you to Sumit Gifts...');
        setTimeout(function () {
          global.location.href = 'index.html';
        }, 900);
      } catch (err) {
        showAlert(alertEl, 'error', err.message || 'OTP verification failed.');
        setBusy(verifyBtn, false, '', 'Verify 6-Digit OTP');
      }
    });

    if (resendBtn) {
      resendBtn.addEventListener('click', async function () {
        clearAlert(alertEl);
        if (!ensureConfigured(alertEl) || !pendingEmail) return;
        resendBtn.disabled = true;
        try {
          var res = await SB.client.auth.resend({
            type: 'signup',
            email: pendingEmail
          });
          if (res.error) {
            showAlert(alertEl, 'error', res.error.message || 'Could not resend OTP.');
            resendBtn.disabled = false;
            return;
          }
          showAlert(alertEl, 'info', 'A new 6-digit OTP has been sent to ' + pendingEmail + '.');
          startCooldown(resendBtn, 60);
        } catch (err) {
          showAlert(alertEl, 'error', err.message || 'Could not resend OTP.');
          resendBtn.disabled = false;
        }
      });
    }

    if (changeEmailBtn) {
      changeEmailBtn.addEventListener('click', function () {
        clearAlert(alertEl);
        step2.hidden = true;
        step1.hidden = false;
      });
    }
  }

  /* ------------------------------------------------------------------------
     FORGOT PASSWORD PAGE (Email -> 6-Digit OTP -> New Password)
     ------------------------------------------------------------------------ */
  function initForgotPassword() {
    var step1 = document.getElementById('forgot-step-1');
    var step2 = document.getElementById('forgot-step-2');
    var step3 = document.getElementById('forgot-step-3');
    if (!step1 || !step2 || !step3) return;

    var form1 = document.getElementById('forgot-email-form');
    var form2 = document.getElementById('forgot-otp-form');
    var form3 = document.getElementById('forgot-reset-form');
    var emailInput = document.getElementById('forgot-email');
    var otpInput = document.getElementById('forgot-otp');
    var newPassInput = document.getElementById('forgot-new-password');
    var confirmPassInput = document.getElementById('forgot-confirm-password');
    var sendBtn = document.getElementById('forgot-send-btn');
    var verifyBtn = document.getElementById('forgot-verify-btn');
    var resetBtn = document.getElementById('forgot-reset-btn');
    var resendBtn = document.getElementById('forgot-resend-btn');
    var emailLabel = document.getElementById('forgot-email-label');
    var alertEl = document.getElementById('auth-alert');

    var targetEmail = '';
    var params = new URLSearchParams(global.location.search);
    var isAdminMode = params.get('mode') === 'admin';
    if (isAdminMode && emailInput && !emailInput.value) {
      emailInput.value = 'chiragbhatiaflp@gmail.com';
    }

    async function sendRecoveryOtp() {
      var res = await SB.client.auth.resetPasswordForEmail(targetEmail);
      return res;
    }

    form1.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearAlert(alertEl);
      if (!ensureConfigured(alertEl)) return;

      var email = (emailInput.value || '').trim().toLowerCase();
      if (!email || email.indexOf('@') === -1) {
        showAlert(alertEl, 'error', 'Please enter a valid email address.');
        return;
      }

      targetEmail = email;
      setBusy(sendBtn, true, 'Sending OTP...', 'Send 6-Digit Reset OTP');
      try {
        var res = await sendRecoveryOtp();
        if (res.error) {
          showAlert(alertEl, 'error', res.error.message || 'Could not send reset OTP.');
          setBusy(sendBtn, false, '', 'Send 6-Digit Reset OTP');
          return;
        }
        if (emailLabel) emailLabel.textContent = targetEmail;
        step1.hidden = true;
        step2.hidden = false;
        showAlert(
          alertEl,
          'info',
          'Recovery OTP requested for ' + targetEmail + '. Check Inbox & Spam. (If it does not arrive, confirm the user exists in Supabase Auth -> Users and Custom SMTP + {{ .Token }} are saved in Reset Password template.)'
        );
        startCooldown(resendBtn, 60);
        if (otpInput) otpInput.focus();
      } catch (err) {
        showAlert(alertEl, 'error', err.message || 'Could not send reset OTP.');
      } finally {
        setBusy(sendBtn, false, '', 'Send 6-Digit Reset OTP');
      }
    });

    form2.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearAlert(alertEl);
      if (!ensureConfigured(alertEl)) return;

      var token = (otpInput.value || '').replace(/\D/g, '');
      if (token.length !== 6) {
        showAlert(alertEl, 'error', 'Please enter the 6-digit OTP code from your email.');
        return;
      }

      setBusy(verifyBtn, true, 'Verifying...', 'Verify OTP');
      try {
        var res = await SB.client.auth.verifyOtp({
          email: targetEmail,
          token: token,
          type: 'recovery'
        });

        if (res.error) {
          showAlert(alertEl, 'error', res.error.message || 'Invalid or expired OTP.');
          setBusy(verifyBtn, false, '', 'Verify OTP');
          return;
        }

        step2.hidden = true;
        step3.hidden = false;
        showAlert(alertEl, 'success', 'OTP verified! Enter your new password below.');
        if (newPassInput) newPassInput.focus();
      } catch (err) {
        showAlert(alertEl, 'error', err.message || 'OTP verification failed.');
      } finally {
        setBusy(verifyBtn, false, '', 'Verify OTP');
      }
    });

    form3.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearAlert(alertEl);
      if (!ensureConfigured(alertEl)) return;

      var pass = newPassInput.value || '';
      var confirm = confirmPassInput.value || '';

      if (pass.length < 6) {
        showAlert(alertEl, 'error', 'New password must be at least 6 characters.');
        return;
      }
      if (pass !== confirm) {
        showAlert(alertEl, 'error', 'Passwords do not match.');
        return;
      }

      setBusy(resetBtn, true, 'Updating...', 'Save New Password');
      try {
        var res = await SB.client.auth.updateUser({ password: pass });
        if (res.error) {
          showAlert(alertEl, 'error', res.error.message || 'Could not update password.');
          setBusy(resetBtn, false, '', 'Save New Password');
          return;
        }

        await SB.client.auth.signOut();
        showAlert(alertEl, 'success', 'Password updated! Redirecting to login...');
        setTimeout(function () {
          global.location.href = (isAdminMode || targetEmail === 'chiragbhatiaflp@gmail.com') ? 'admin-login.html' : 'login.html';
        }, 1100);
      } catch (err) {
        showAlert(alertEl, 'error', err.message || 'Failed to update password.');
        setBusy(resetBtn, false, '', 'Save New Password');
      }
    });

    if (resendBtn) {
      resendBtn.addEventListener('click', async function () {
        clearAlert(alertEl);
        if (!ensureConfigured(alertEl) || !targetEmail) return;
        resendBtn.disabled = true;
        try {
          var res = await sendRecoveryOtp();
          if (res.error) {
            showAlert(alertEl, 'error', res.error.message || 'Could not resend OTP.');
            resendBtn.disabled = false;
            return;
          }
          showAlert(alertEl, 'info', 'A new 6-digit reset OTP was sent to ' + targetEmail + '.');
          startCooldown(resendBtn, 60);
        } catch (err) {
          showAlert(alertEl, 'error', err.message || 'Could not resend OTP.');
          resendBtn.disabled = false;
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initLogin();
    initAdminLogin();
    initSignup();
    initForgotPassword();
  });
})(window);
