import React, { useState } from 'react';
import { X, Shield, Copy, CheckCircle } from 'lucide-react';
import './TwoFactorSetup.css';

const TwoFactorSetup = ({ onClose, onSuccess }) => {
  const [step, setStep] = useState(1); // 1: QR Code, 2: Verification
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Step 1: Generate QR Code and Secret
  const handleGenerateSetup = async () => {
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/two-factor/setup', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setQrCode(data.qrCode);
        setSecret(data.secret);
        setBackupCodes(data.backupCodes);
        setStep(2);
      } else {
        setError('Failed to generate 2FA setup');
      }
    } catch (error) {
      console.error('Error generating 2FA setup:', error);
      setError('Error generating 2FA setup');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify and Enable 2FA
  const handleVerifyAndEnable = async () => {
    if (!verificationCode.trim()) {
      setError('Please enter the verification code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/two-factor/verify-setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ token: verificationCode.trim() })
      });

      if (response.ok) {
        alert('2FA enabled successfully! Please save your backup codes in a safe place.');
        onSuccess && onSuccess();
        onClose();
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Invalid verification code');
      }
    } catch (error) {
      console.error('Error verifying 2FA:', error);
      setError('Error verifying 2FA');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadBackupCodes = () => {
    const codesText = backupCodes.join('\n');
    const blob = new Blob([codesText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fyhive-2fa-backup-codes.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="two-factor-modal-overlay">
      <div className="two-factor-modal">
        <div className="two-factor-modal-header">
          <h2><Shield size={24} /> Enable Two-Factor Authentication</h2>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="two-factor-modal-content">
          {step === 1 && (
            <div className="step-1">
              <div className="step-indicator">
                <div className="step active">1</div>
                <div className="step-line"></div>
                <div className="step">2</div>
              </div>
              <h3>Step 1: Install Authenticator App</h3>
              <p>To enable 2FA, you'll need an authenticator app like Google Authenticator, Authy, or Microsoft Authenticator.</p>

              <div className="app-links">
                <a href="https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2" target="_blank" rel="noopener noreferrer">
                  Google Authenticator (Android)
                </a>
                <a href="https://apps.apple.com/app/google-authenticator/id388497605" target="_blank" rel="noopener noreferrer">
                  Google Authenticator (iOS)
                </a>
                <a href="https://authy.com/download/" target="_blank" rel="noopener noreferrer">
                  Authy (Cross-platform)
                </a>
              </div>

              <button
                className="primary-btn"
                onClick={handleGenerateSetup}
                disabled={loading}
              >
                {loading ? 'Generating...' : 'Generate QR Code'}
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="step-2">
              <div className="step-indicator">
                <div className="step completed">1</div>
                <div className="step-line completed"></div>
                <div className="step active">2</div>
              </div>

              <div className="qr-section">
                <h3>Step 2: Scan QR Code</h3>
                <p>Scan this QR code with your authenticator app:</p>
                <div className="qr-code">
                  <img src={qrCode} alt="2FA QR Code" />
                </div>

                <div className="manual-entry">
                  <p>Or enter this code manually:</p>
                  <div className="secret-code">
                    <code>{secret}</code>
                    <button
                      className="copy-btn"
                      onClick={() => copyToClipboard(secret)}
                      title="Copy to clipboard"
                    >
                      {copied ? <CheckCircle size={16} color="#4CAF50" /> : <Copy size={16} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="backup-codes-section">
                <h3>Backup Codes</h3>
                <p>Save these backup codes in a safe place. You can use them to access your account if you lose your device:</p>
                <div className="backup-codes">
                  {backupCodes.map((code, index) => (
                    <code key={index}>{code}</code>
                  ))}
                </div>
                <button
                  className="download-btn"
                  onClick={downloadBackupCodes}
                >
                  Download Backup Codes
                </button>
              </div>

              <div className="verification-section">
                <h3>Verify Setup</h3>
                <p>Enter the 6-digit code from your authenticator app:</p>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  className="verification-input"
                />
                {error && <p className="error-message">{error}</p>}
                <button
                  className="primary-btn"
                  onClick={handleVerifyAndEnable}
                  disabled={loading || verificationCode.length !== 6}
                >
                  {loading ? 'Verifying...' : 'Enable 2FA'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TwoFactorSetup;
