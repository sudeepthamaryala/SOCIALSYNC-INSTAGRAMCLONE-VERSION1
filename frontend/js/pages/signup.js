// Signup Page

const SignupPage = {
    render() {
        const app = document.getElementById('app');

        app.innerHTML = `
            <div class="auth-container">
                <div class="auth-card">
                    <div class="auth-logo">
                        <h1>Social Sync</h1>
                        <p style="color: var(--text-secondary); font-size: 17px; font-weight: 600; margin-top: 8px; text-align: center;">
                            Sign up to see photos and videos from your friends.
                        </p>
                    </div>

                    <form id="signup-form" class="auth-form" style="margin-top: 24px;">
                        <div class="form-group">
                            <div style="display: flex; gap: 8px; align-items: flex-start;">
                                <div style="flex: 1;">
                                    <input 
                                        type="email" 
                                        id="email" 
                                        class="form-input" 
                                        placeholder="Email"
                                        required
                                    />
                                    <div class="form-error" id="email-error"></div>
                                </div>
                                <button 
                                    type="button" 
                                    id="verify-email-btn" 
                                    class="btn btn-secondary" 
                                    style="padding: 10px 16px; white-space: nowrap; display: none;"
                                >
                                    Verify Email
                                </button>
                                <span 
                                    id="email-verified-indicator" 
                                    style="color: var(--success); font-size: 20px; padding: 10px; display: none;"
                                    title="Email verified"
                                >
                                    <i class="fas fa-check-circle"></i>
                                </span>
                            </div>
                        </div>

                        <div class="form-group">
                            <input 
                                type="text" 
                                id="fullName" 
                                class="form-input" 
                                placeholder="Full Name"
                                required
                            />
                            <div class="form-error" id="fullName-error"></div>
                        </div>

                        <div class="form-group">
                            <input 
                                type="text" 
                                id="username" 
                                class="form-input" 
                                placeholder="Username"
                                required
                            />
                            <div class="form-error" id="username-error"></div>
                        </div>

                        <div class="form-group">
                            <input 
                                type="password" 
                                id="password" 
                                class="form-input" 
                                placeholder="Password"
                                required
                            />
                            <div class="form-error" id="password-error"></div>
                        </div>

                        <button type="submit" class="btn btn-primary btn-block" id="signup-btn">
                            Sign Up
                        </button>

                        <p style="color: var(--text-secondary); font-size: 12px; text-align: center; margin-top: 16px;">
                            By signing up, you agree to our Terms, Data Policy and Cookies Policy.
                        </p>
                    </form>

                    <div class="auth-divider">
                        <span>OR</span>
                    </div>

                    <div style="text-align: center; color: var(--text-secondary); font-size: 14px;">
                        Have an account? 
                        <a href="#/login" style="color: var(--primary); font-weight: 600;">Log in</a>
                    </div>
                </div>
            </div>
        `;

        this.setupFormHandlers();
    },

    setupFormHandlers() {
        const form = document.getElementById('signup-form');
        const signupBtn = document.getElementById('signup-btn');
        const emailInput = document.getElementById('email');
        const verifyEmailBtn = document.getElementById('verify-email-btn');
        const emailVerifiedIndicator = document.getElementById('email-verified-indicator');

        this.emailVerified = false;
        this.verificationEmail = '';

        // Show/hide verify button based on email input
        emailInput.addEventListener('input', () => {
            const email = emailInput.value.trim();
            if (isValidEmail(email)) {
                verifyEmailBtn.style.display = 'inline-block';
            } else {
                verifyEmailBtn.style.display = 'none';
                this.emailVerified = false;
                emailVerifiedIndicator.style.display = 'none';
            }

            // Reset verification if email changed
            if (email !== this.verificationEmail) {
                this.emailVerified = false;
                emailVerifiedIndicator.style.display = 'none';
                verifyEmailBtn.style.display = isValidEmail(email) ? 'inline-block' : 'none';
            }
        });

        // Verify email button click
        verifyEmailBtn.addEventListener('click', async () => {
            const email = emailInput.value.trim();
            if (!isValidEmail(email)) {
                this.showError('email', 'Please enter a valid email');
                return;
            }

            this.verificationEmail = email;
            this.openEmailVerificationModal(email);
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = emailInput.value.trim();
            const fullName = document.getElementById('fullName').value.trim();
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;

            // Clear previous errors
            document.querySelectorAll('.form-error').forEach(el => el.textContent = '');
            document.querySelectorAll('.form-input').forEach(el => el.classList.remove('error'));

            // Validate
            let hasError = false;

            if (!email || !isValidEmail(email)) {
                this.showError('email', 'Please enter a valid email address');
                hasError = true;
            }

            // Check if email is verified
            if (!this.emailVerified || email !== this.verificationEmail) {
                this.showError('email', 'Please verify your email before signing up');
                Toast.error('Please verify your email first');
                hasError = true;
            }

            if (!fullName || fullName.length < 1) {
                this.showError('fullName', 'Full name is required');
                hasError = true;
            }

            if (!username || !isValidUsername(username)) {
                this.showError('username', 'Username must be 3-30 characters and contain only letters, numbers, dots and underscores');
                hasError = true;
            }

            if (!password || password.length < 6) {
                this.showError('password', 'Password must be at least 6 characters');
                hasError = true;
            }

            if (hasError) return;

            // Submit
            try {
                signupBtn.disabled = true;
                signupBtn.textContent = 'Signing up...';

                const response = await api.register({
                    email,
                    fullName,
                    username,
                    password
                });

                Auth.currentUser = response.user;
                Toast.success('Welcome to Social Sync!');

                // Redirect to home
                window.location.hash = '#/';
            } catch (error) {
                Toast.error(error.message || 'Signup failed');

                // Try to show specific field errors
                if (error.message.includes('email')) {
                    this.showError('email', error.message);
                } else if (error.message.includes('username')) {
                    this.showError('username', error.message);
                } else {
                    this.showError('password', error.message);
                }
            } finally {
                signupBtn.disabled = false;
                signupBtn.textContent = 'Sign Up';
            }
        });
    },

    openEmailVerificationModal(email) {
        const content = `
            <div style="text-align: center; margin-bottom: 24px;">
                <i class="fas fa-envelope" style="font-size: 48px; color: var(--primary);"></i>
                <h3 style="margin-top: 16px;">Verify Your Email</h3>
                <p class="text-secondary" style="font-size: 14px;">We'll send a verification code to<br><strong>${email}</strong></p>
            </div>
            <div id="otp-step" style="display: none;">
                <div class="form-group">
                    <label class="form-label">Enter 6-Digit Code</label>
                    <input 
                        type="text" 
                        id="signup-otp" 
                        class="form-input" 
                        placeholder="Enter OTP"
                        maxlength="6"
                        style="text-align: center; font-size: 20px; letter-spacing: 6px;"
                    />
                    <div class="form-error" id="signup-otp-error"></div>
                </div>
                <div style="text-align: center; margin-top: 16px;">
                    <a href="#" 
                       onclick="event.preventDefault(); SignupPage.resendSignupOTP();" 
                       style="color: var(--primary); font-size: 14px; text-decoration: none;">
                        Resend Code
                    </a>
                </div>
            </div>
        `;

        const buttons = [
            {
                text: 'Send Code',
                className: 'btn-primary',
                onClick: async () => {
                    await this.sendEmailVerificationOTP(email);
                },
                closeOnClick: false
            }
        ];

        Modal.show('Email Verification', content, buttons);
        this.currentVerificationEmail = email;
    },

    async sendEmailVerificationOTP(email) {
        try {
            const btn = document.querySelector('.modal-footer .btn-primary');
            btn.disabled = true;
            btn.textContent = 'Sending...';

            const response = await api.verifySignupEmail(email);

            if (response.success) {
                Toast.success('Verification code sent to your email!');

                // Switch to OTP input step
                document.getElementById('otp-step').style.display = 'block';

                // Recreate the modal with the new button handler for "Verify Code"
                const content = document.querySelector('.modal-body').innerHTML;
                const buttons = [
                    {
                        text: 'Verify Code',
                        className: 'btn-primary',
                        onClick: async () => {
                            await this.verifyEmailOTP(email);
                        },
                        closeOnClick: false
                    }
                ];

                Modal.close();
                Modal.show('Email Verification', content, buttons);
            } else {
                Toast.error(response.message || 'Failed to send code');
                btn.disabled = false;
                btn.textContent = 'Send Code';
            }
        } catch (error) {
            Toast.error(error.message || 'Failed to send code');
            const btn = document.querySelector('.modal-footer .btn-primary');
            btn.disabled = false;
            btn.textContent = 'Send Code';
        }
    },

    async verifyEmailOTP(email) {
        const otp = document.getElementById('signup-otp').value.trim();
        const errorEl = document.getElementById('signup-otp-error');

        if (!otp) {
            errorEl.textContent = 'Please enter the code';
            return;
        }

        if (otp.length !== 6 || !/^\d+$/.test(otp)) {
            errorEl.textContent = 'Code must be 6 digits';
            return;
        }

        try {
            const btn = document.querySelector('.modal-footer .btn-primary');
            btn.disabled = true;
            btn.textContent = 'Verifying...';

            const response = await api.verifyOTP(email, otp);

            if (response.success) {
                this.emailVerified = true;
                this.verificationEmail = email;

                // Update UI
                document.getElementById('verify-email-btn').style.display = 'none';
                document.getElementById('email-verified-indicator').style.display = 'inline-block';

                Modal.close();
                Toast.success('Email verified successfully!');
            } else {
                errorEl.textContent = response.message || 'Invalid code';
                btn.disabled = false;
                btn.textContent = 'Verify Code';
            }
        } catch (error) {
            const errorEl = document.getElementById('signup-otp-error');
            errorEl.textContent = error.message || 'Invalid code';
            const btn = document.querySelector('.modal-footer .btn-primary');
            btn.disabled = false;
            btn.textContent = 'Verify Code';
        }
    },

    async resendSignupOTP() {
        try {
            Toast.info('Resending code...');
            const response = await api.verifySignupEmail(this.currentVerificationEmail);
            if (response.success) {
                Toast.success('Code resent to your email!');
            } else {
                Toast.error('Failed to resend code');
            }
        } catch (error) {
            Toast.error('Failed to resend code');
        }
    },

    showError(fieldId, message) {
        const errorEl = document.getElementById(`${fieldId}-error`);
        const inputEl = document.getElementById(fieldId);

        if (errorEl) {
            errorEl.textContent = message;
        }
        if (inputEl) {
            inputEl.classList.add('error');
        }
    }
};
