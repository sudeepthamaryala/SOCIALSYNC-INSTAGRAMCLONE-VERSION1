// Test script for Forgot Password API endpoints

const API_BASE_URL = 'http://127.0.0.1:3000/api';

async function testForgotPassword() {
    console.log('='.repeat(50));
    console.log('Testing Forgot Password API');
    console.log('='.repeat(50));

    const testEmail = 'test@example.com'; // Change to a real email in your database
    let testOTP = '';

    try {
        // Test 1: Send OTP to email
        console.log('\n1. Testing: Send OTP to email...');
        const sendResponse = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: testEmail })
        });
        const sendData = await sendResponse.json();
        console.log('Response:', sendData);

        if (sendData.success) {
            console.log('✓ OTP sent successfully');
            console.log('⚠️  Check your email for the OTP code');

            // Prompt for OTP (in real testing, get this from email)
            const readline = require('readline').createInterface({
                input: process.stdin,
                output: process.stdout
            });

            testOTP = await new Promise(resolve => {
                readline.question('\nEnter the OTP from your email: ', answer => {
                    readline.close();
                    resolve(answer.trim());
                });
            });

            // Test 2: Verify OTP
            console.log('\n2. Testing: Verify OTP...');
            const verifyResponse = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: testEmail, otp: testOTP })
            });
            const verifyData = await verifyResponse.json();
            console.log('Response:', verifyData);

            if (verifyData.success) {
                console.log('✓ OTP verified successfully');

                // Test 3: Reset password
                console.log('\n3. Testing: Reset password...');
                const resetResponse = await fetch(`${API_BASE_URL}/auth/reset-password`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: testEmail,
                        otp: testOTP,
                        newPassword: 'newpassword123'
                    })
                });
                const resetData = await resetResponse.json();
                console.log('Response:', resetData);

                if (resetData.success) {
                    console.log('✓ Password reset successfully');
                    console.log('\n' + '='.repeat(50));
                    console.log('ALL TESTS PASSED! ✓');
                    console.log('='.repeat(50));
                } else {
                    console.log('✗ Password reset failed:', resetData.message);
                }
            } else {
                console.log('✗ OTP verification failed:', verifyData.message);
            }
        } else {
            console.log('✗ OTP send failed:', sendData.message);
        }

        // Test 4: Test invalid cases
        console.log('\n4. Testing: Invalid OTP...');
        const invalidVerifyResponse = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: testEmail, otp: '000000' })
        });
        const invalidVerifyData = await invalidVerifyResponse.json();
        console.log('Response:', invalidVerifyData);
        if (!invalidVerifyData.success) {
            console.log('✓ Correctly rejected invalid OTP');
        }

    } catch (error) {
        console.error('\n✗ Error during testing:', error.message);
    }
}

// Run tests
testForgotPassword();
