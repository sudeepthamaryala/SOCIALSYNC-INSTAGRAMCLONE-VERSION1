// Login Page

const LoginPage = {
    render() {
        const app = document.getElementById('app');

        app.innerHTML = `
            <div class="auth-container">
                <div class="auth-card">
                    <div class="auth-logo">
                        <h1>Social Sync</h1>
                    </div>

                    <form id="login-form" class="auth-form">
                        <div class="form-group">
                            <input 
                                type="text" 
                                id="emailOrUsername" 
                                class="form-input" 
                                placeholder="Username or email"
                                required
                            />
                            <div class="form-error" id="emailOrUsername-error"></div>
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

                        <div style="text-align: right; margin-bottom: 16px;">
                            <a href="#" 
                               onclick="event.preventDefault(); LoginPage.openForgotPassword();" 
                               style="color: var(--primary); font-size: 14px; text-decoration: none;">
                                Forgot Password?
                            </a>
                        </div>

                        <button type="submit" class="btn btn-primary btn-block" id="login-btn">
                            Log In
                        </button>
                    </form>

                    <div class="auth-divider">
                        <span>OR</span>
                    </div>

                    <div style="text-align: center; color: var(--text-secondary); font-size: 14px;">
                        Don't have an account? 
                        <a href="#/signup" style="color: var(--primary); font-weight: 600;">Sign up</a>
                    </div>
                </div>
            </div>
        `;

        this.setupFormHandlers();
    },

    setupFormHandlers() {
        const form = document.getElementById('login-form');
        const loginBtn = document.getElementById('login-btn');

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const emailOrUsername = document.getElementById('emailOrUsername').value.trim();
            const password = document.getElementById('password').value;

            // Clear previous errors
            document.querySelectorAll('.form-error').forEach(el => el.textContent = '');
            document.querySelectorAll('.form-input').forEach(el => el.classList.remove('error'));

            // Validate
            let hasError = false;

            if (!emailOrUsername) {
                this.showError('emailOrUsername', 'Username or email is required');
                hasError = true;
            }

            if (!password) {
                this.showError('password', 'Password is required');
                hasError = true;
            }

            if (hasError) return;

            // Submit
            try {
                loginBtn.disabled = true;
                loginBtn.textContent = 'Logging in...';

                const response = await api.login({
                    emailOrUsername,
                    password
                });

                Auth.currentUser = response.user;
                Toast.success('Welcome back!');

                // Redirect to home
                window.location.hash = '#/';
            } catch (error) {
                Toast.error(error.message || 'Login failed');
                this.showError('password', error.message || 'Invalid credentials');
            } finally {
                loginBtn.disabled = false;
                loginBtn.textContent = 'Log In';
            }
        });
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
    },

    openForgotPassword() {
        this.forgotPasswordStep = 1;
        this.forgotPasswordData = {
            email: '',
            otp: ''
        };
        this.renderForgotPasswordModal();
    },

    renderForgotPasswordModal() {
        let content = '';

        if (this.forgotPasswordStep === 1) {
            // Step 1: Email Input
            content = `
                <div style="text-align: center; margin-bottom: 24px;">
                    <i class="fas fa-key" style="font-size: 48px; color: var(--primary);"></i>
                    <h3 style="margin-top: 16px;">Forgot Password?</h3>
                    <p class="text-secondary" style="font-size: 14px;">Enter your email to receive an OTP</p>
                </div>
                <div class="form-group">
                    <label class="form-label">Email Address</label>
                    <input 
                        type="email" 
                        id="forgot-email" 
                        class="form-input" 
                        placeholder="Enter your email"
                        value="${this.forgotPasswordData.email}"
                    />
                    <div class="form-error" id="forgot-email-error"></div>
                </div>
            `;
        } else if (this.forgotPasswordStep === 2) {
            // Step 2: OTP Verification
            content = `
                <div style="text-align: center; margin-bottom: 24px;">
                    <i class="fas fa-envelope-open" style="font-size: 48px; color: var(--primary);"></i>
                    <h3 style="margin-top: 16px;">Verify OTP</h3>
                    <p class="text-secondary" style="font-size: 14px;">Enter the 6-digit code sent to<br><strong>${this.forgotPasswordData.email}</strong></p>
                </div>
                <div class="form-group">
                    <label class="form-label">OTP Code</label>
                    <input 
                        type="text" 
                        id="forgot-otp" 
                        class="form-input" 
                        placeholder="Enter 6-digit OTP"
                        maxlength="6"
                        style="text-align: center; font-size: 20px; letter-spacing: 6px;"
                    />
                    <div class="form-error" id="forgot-otp-error"></div>
                </div>
                <div style="text-align: center; margin-top: 16px;">
                    <a href="#" 
                       onclick="event.preventDefault(); LoginPage.resendOTP();" 
                       style="color: var(--primary); font-size: 14px; text-decoration: none;">
                        Resend OTP
                    </a>
                </div>
            `;
        } else if (this.forgotPasswordStep === 3) {
            // Step 3: New Password
            content = `
                <div style="text-align: center; margin-bottom: 24px;">
                    <i class="fas fa-lock" style="font-size: 48px; color: var(--primary);"></i>
                    <h3 style="margin-top: 16px;">Create New Password</h3>
                    <p class="text-secondary" style="font-size: 14px;">Enter your new password</p>
                </div>
                <div class="form-group">
                    <label class="form-label">New Password</label>
                    <input 
                        type="password" 
                        id="forgot-new-password" 
                        class="form-input" 
                        placeholder="Enter new password"
                        minlength="6"
                    />
                    <div class="form-error" id="forgot-new-password-error"></div>
                </div>
                <div class="form-group">
                    <label class="form-label">Confirm Password</label>
                    <input 
                        type="password" 
                        id="forgot-confirm-password" 
                        class="form-input" 
                        placeholder="Re-enter password"
                        minlength="6"
                    />
                    <div class="form-error" id="forgot-confirm-password-error"></div>
                </div>
            `;
        }

        const buttons = [];

        if (this.forgotPasswordStep > 1) {
            buttons.push({
                text: 'Back',
                className: 'btn-secondary',
                onClick: () => {
                    this.forgotPasswordStep--;
                    this.renderForgotPasswordModal();
                }
            });
        }

        buttons.push({
            text: this.forgotPasswordStep === 1 ? 'Send OTP' :
                this.forgotPasswordStep === 2 ? 'Verify OTP' : 'Reset Password',
            className: 'btn-primary',
            onClick: async () => {
                await this.handleForgotPasswordStep();
            },
            closeOnClick: false
        });

        Modal.show('Forgot Password', content, buttons);
    },

    async handleForgotPasswordStep() {
        // Clear previous errors
        document.querySelectorAll('.form-error').forEach(el => el.textContent = '');

        if (this.forgotPasswordStep === 1) {
            // Send OTP
            const email = document.getElementById('forgot-email').value.trim();

            if (!email) {
                document.getElementById('forgot-email-error').textContent = 'Email is required';
                return;
            }

            if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
                document.getElementById('forgot-email-error').textContent = 'Invalid email format';
                return;
            }

            try {
                const btn = document.querySelector('.modal-footer .btn-primary');
                btn.disabled = true;
                btn.textContent = 'Sending...';

                const response = await api.forgotPassword(email);

                if (response.success) {
                    this.forgotPasswordData.email = email;
                    this.forgotPasswordStep = 2;
                    Toast.success('OTP sent to your email!');
                    this.renderForgotPasswordModal();
                } else {
                    Toast.error(response.message || 'Failed to send OTP');
                    btn.disabled = false;
                    btn.textContent = 'Send OTP';
                }
            } catch (error) {
                Toast.error(error.message || 'Failed to send OTP');
                const btn = document.querySelector('.modal-footer .btn-primary');
                btn.disabled = false;
                btn.textContent = 'Send OTP';
            }

        } else if (this.forgotPasswordStep === 2) {
            // Verify OTP
            const otp = document.getElementById('forgot-otp').value.trim();

            if (!otp) {
                document.getElementById('forgot-otp-error').textContent = 'OTP is required';
                return;
            }

            if (otp.length !== 6 || !/^\d+$/.test(otp)) {
                document.getElementById('forgot-otp-error').textContent = 'OTP must be 6 digits';
                return;
            }

            try {
                const btn = document.querySelector('.modal-footer .btn-primary');
                btn.disabled = true;
                btn.textContent = 'Verifying...';

                const response = await api.verifyOTP(this.forgotPasswordData.email, otp);

                if (response.success) {
                    this.forgotPasswordData.otp = otp;
                    this.forgotPasswordStep = 3;
                    Toast.success('OTP verified successfully!');
                    this.renderForgotPasswordModal();
                } else {
                    Toast.error(response.message || 'Invalid OTP');
                    const btn = document.querySelector('.modal-footer .btn-primary');
                    btn.disabled = false;
                    btn.textContent = 'Verify OTP';
                }
            } catch (error) {
                Toast.error(error.message || 'Invalid OTP');
                const btn = document.querySelector('.modal-footer .btn-primary');
                btn.disabled = false;
                btn.textContent = 'Verify OTP';
            }

        } else if (this.forgotPasswordStep === 3) {
            // Reset Password
            const newPassword = document.getElementById('forgot-new-password').value;
            const confirmPassword = document.getElementById('forgot-confirm-password').value;

            if (!newPassword) {
                document.getElementById('forgot-new-password-error').textContent = 'Password is required';
                return;
            }

            if (newPassword.length < 6) {
                document.getElementById('forgot-new-password-error').textContent = 'Password must be at least 6 characters';
                return;
            }

            if (!confirmPassword) {
                document.getElementById('forgot-confirm-password-error').textContent = 'Please confirm your password';
                return;
            }

            if (newPassword !== confirmPassword) {
                document.getElementById('forgot-confirm-password-error').textContent = 'Passwords do not match';
                return;
            }

            try {
                const btn = document.querySelector('.modal-footer .btn-primary');
                btn.disabled = true;
                btn.textContent = 'Resetting...';

                const response = await api.resetPassword(
                    this.forgotPasswordData.email,
                    this.forgotPasswordData.otp,
                    newPassword
                );

                if (response.success) {
                    Modal.close();
                    Toast.success('Password setting complete, please login');

                    // Clear login form
                    document.getElementById('emailOrUsername').value = '';
                    document.getElementById('password').value = '';

                    // Reset forgot password data
                    this.forgotPasswordData = { email: '', otp: '' };
                    this.forgotPasswordStep = 1;
                } else {
                    Toast.error(response.message || 'Failed to reset password');
                    const btn = document.querySelector('.modal-footer .btn-primary');
                    btn.disabled = false;
                    btn.textContent = 'Reset Password';
                }
            } catch (error) {
                Toast.error(error.message || 'Failed to reset password');
                const btn = document.querySelector('.modal-footer .btn-primary');
                btn.disabled = false;
                btn.textContent = 'Reset Password';
            }
        }
    },

    async resendOTP() {
        try {
            Toast.info('Resending OTP...');
            const response = await api.forgotPassword(this.forgotPasswordData.email);
            if (response.success) {
                Toast.success('OTP resent to your email!');
            } else {
                Toast.error('Failed to resend OTP');
            }
        } catch (error) {
            Toast.error('Failed to resend OTP');
        }
    }
};
