import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Eye, EyeOff, FileText, UserCheck, ArrowLeft, LogOut, AlertTriangle, Bell, Lock, Moon, Sun, History, UserX, Trash2, Download, Globe, Filter, Sliders, BarChart3, Share2, Mail, Search } from 'lucide-react';
import { useLanguage } from '../../src/LanguageContext.jsx';
import Navbar from '../Navbar.jsx';
import { useToast } from '../ToastSystem.jsx';
import ChangePassword from './ChangePassword.jsx';
import TwoFactorSetup from './TwoFactorSetup.jsx';
import ManageBlockedUsers from './ManageBlockedUsers.jsx';
import LoginHistory from './LoginHistory.jsx';
import './Settings.css';


const Settings = () => {
  const navigate = useNavigate();
  const { changeLanguage, t } = useLanguage();
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({
    bio: '',
    profilePicture: '',
    isProfilePublic: true,
    isPostsPublic: true,
    requireFollowerApproval: false,
    contentPreferences: {
      ageRestriction: 'all',
      contentFilters: {
        showMature: true,
        showSensitive: true,
        showViolence: true,
        showNSFW: false
      },
      languagePreference: 'en'
    },
    dataSharing: {
      analyticsTracking: true,
      thirdPartyIntegrations: false,
      dataUsageAnalytics: true,
      marketingEmails: false,
      researchParticipation: false
    }
  });
  const [saving, setSaving] = useState(false);
  const [initialSettings, setInitialSettings] = useState({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showTwoFactorSetup, setShowTwoFactorSetup] = useState(false);
const [showManageBlockedUsers, setShowManageBlockedUsers] = useState(false);
  const [showLoginHistory, setShowLoginHistory] = useState(false);
  const [downloadingData, setDownloadingData] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    const fetchSettings = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/profile', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
          const backendTheme = userData.theme || 'light';
          const currentTheme = localStorage.getItem('theme') || backendTheme;
          setSettings({
            isProfilePublic: userData.isProfilePublic !== undefined ? userData.isProfilePublic : true,
            isPostsPublic: userData.isPostsPublic !== undefined ? userData.isPostsPublic : true,
            requireFollowerApproval: userData.requireFollowerApproval !== undefined ? userData.requireFollowerApproval : false,
            notifications: userData.notifications || {
              likes: true,
              comments: true,
              follows: true,
              newFollowers: true,
              newsletter: true
            },
            twoFactorEnabled: userData.twoFactorEnabled || false,
            theme: currentTheme,
            contentPreferences: userData.contentPreferences || {
              ageRestriction: 'all',
              contentFilters: {
                showMature: true,
                showSensitive: true,
                showViolence: true,
                showNSFW: false
              },
              languagePreference: 'en'
            },
            dataSharing: userData.dataSharing || {
              analyticsTracking: true,
              thirdPartyIntegrations: false,
              dataUsageAnalytics: true,
              marketingEmails: false,
              researchParticipation: false
            }
          });
          // Apply theme on load
          document.documentElement.setAttribute('data-theme', currentTheme);
          // Apply language preference on load - account setting first.
          const savedLanguage = localStorage.getItem('language');
          const backendLanguage = userData.contentPreferences?.languagePreference;
          const language = backendLanguage || savedLanguage || 'en';
          changeLanguage(language);
          // Set initial settings for comparison
          setInitialSettings({
            isProfilePublic: userData.isProfilePublic !== undefined ? userData.isProfilePublic : true,
            isPostsPublic: userData.isPostsPublic !== undefined ? userData.isPostsPublic : true,
            requireFollowerApproval: userData.requireFollowerApproval !== undefined ? userData.requireFollowerApproval : false,
            notifications: userData.notifications || {
              likes: true,
              comments: true,
              follows: true,
              newFollowers: true,
              newsletter: true
            },
            twoFactorEnabled: userData.twoFactorEnabled || false,
            theme: backendTheme,
            contentPreferences: userData.contentPreferences || {
              ageRestriction: 'all',
              contentFilters: {
                showMature: true,
                showSensitive: true,
                showViolence: true,
                showNSFW: false
              },
              languagePreference: 'en'
            },
            dataSharing: userData.dataSharing || {
              analyticsTracking: true,
              thirdPartyIntegrations: false,
              dataUsageAnalytics: true,
              marketingEmails: false,
              researchParticipation: false
            }
          });
        } else {
          navigate('/login');
        }
      } catch (error) {
        console.error('Error fetching settings:', error);
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  // Handle browser beforeunload event for unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        return e.returnValue;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleSettingChange = (settingName, value) => {
    setSettings(prev => ({
      ...prev,
      [settingName]: value
    }));

    // Apply theme change immediately to UI only (not localStorage until saved)
    if (settingName === 'theme') {
      document.documentElement.setAttribute('data-theme', value);
    }

    // Apply language change immediately
    if (settingName === 'contentPreferences') {
      const newLanguage = value?.languagePreference;
      if (newLanguage) {
        changeLanguage(newLanguage);
      }
    }
  };

  // Check for unsaved changes whenever settings change
  useEffect(() => {
    const hasChanges = JSON.stringify(settings) !== JSON.stringify(initialSettings);
    setHasUnsavedChanges(hasChanges);
  }, [settings, initialSettings]);

  const handleSaveSettings = async () => {
    setSaving(true);
    const token = localStorage.getItem('token');
    try {
      const response = await fetch('http://localhost:5000/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(settings)
      });

      if (response.ok) {
        const updatedUser = await response.json();
        setUser(updatedUser);
        // Save theme to localStorage after successful save
        localStorage.setItem('theme', settings.theme);
        // Save language preference to localStorage after successful save
        localStorage.setItem('language', settings.contentPreferences?.languagePreference || 'en');
        // Update initial settings to current settings after successful save
        setInitialSettings(settings);
        setHasUnsavedChanges(false);
        alert('Settings saved successfully!');
      } else {
        alert('Failed to save settings');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Error saving settings');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    // Show confirmation dialog
    const confirmed = window.confirm(
      'Are you sure you want to logout?\n\n' +
      'You will be redirected to the login page and will need to sign in again to access your account.'
    );

    if (confirmed) {
      // Clear all authentication data
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      sessionStorage.clear();
      toast.info('You have been logged out');

      // Redirect to login page
      navigate('/login');
    }
  };

  const handleDeleteAccount = async () => {
    // First confirmation
    const confirmed1 = window.confirm(
      '⚠️ WARNING: Delete Account\n\n' +
      'This action cannot be undone. This will permanently delete your account and remove all your data from our servers.\n\n' +
      'Are you absolutely sure you want to delete your account?'
    );

    if (!confirmed1) return;

    // Second confirmation with password
    const password = prompt('Please enter your password to confirm account deletion:');
    if (!password) return;

    // Third confirmation
    const confirmed3 = window.confirm(
      'FINAL WARNING: This is your last chance to cancel.\n\n' +
      'Once you delete your account:\n' +
      '• All your posts, likes, and comments will be permanently removed\n' +
      '• You will be unfollowed from all accounts and lose all followers\n' +
      '• All your notifications will be deleted\n' +
      '• You will lose access to your profile and all data\n\n' +
      'This action CANNOT be reversed.\n\n' +
      'Type "DELETE" to confirm:'
    );

    if (confirmed3 && password) {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:5000/api/profile', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ password })
        });

        if (response.ok) {
          // Clear all authentication data
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          sessionStorage.clear();

          alert('Your account has been successfully deleted.');
          toast.warning('Your account has been deleted');
          // Redirect to home page
          navigate('/');
        } else {
          const error = await response.json();
          alert(`Failed to delete account: ${error.error}`);
          toast.error(`Failed to delete account: ${error.error}`);
        }
      } catch (error) {
        console.error('Error deleting account:', error);
        alert('Error deleting account. Please try again.');
        toast.error('Error deleting account. Please try again.');
      }
    }
  };

  // GDPR: Download user data
  const handleDownloadData = async () => {
    const confirmed = window.confirm(
      '📥 Download Your Data (GDPR)\n\n' +
      'This will generate a JSON file containing:\n' +
      '• Your profile information\n' +
      '• All your posts\n' +
      '• Your notifications history\n' +
      '• Your followers and following lists\n\n' +
      'Click OK to proceed with the download.'
    );

    if (!confirmed) return;

    setDownloadingData(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/profile/download-data', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        // Get the blob from the response
        const blob = await response.blob();
        
        // Create a URL for the blob
        const url = window.URL.createObjectURL(blob);
        
        // Create a temporary anchor element to trigger download
        const link = document.createElement('a');
        link.href = url;
        
        // Get filename from content-disposition header or generate one
        const contentDisposition = response.headers.get('Content-Disposition');
        let filename = `fyhive-data-${user.username}-${new Date().toISOString().split('T')[0]}.json`;
        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
          if (filenameMatch) {
            filename = filenameMatch[1].replace(/['"]/g, '');
          }
        }
        
        link.setAttribute('download', filename);
        
        // Append to body, click, and remove
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Clean up the URL
        window.URL.revokeObjectURL(url);
        
        alert('Your data has been downloaded successfully!');
      } else {
        const error = await response.json();
        alert(`Failed to download data: ${error.error}`);
      }
    } catch (error) {
      console.error('Error downloading data:', error);
      alert('Error downloading data. Please try again.');
    } finally {
      setDownloadingData(false);
    }
  };


  if (loading) {
    return (
      <div className="settings-page">
        <Navbar />
        <div className="loading">Loading settings...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="settings-page">
      <Navbar />
      <div className="settings-container">
        <div className="settings-header">
          <button className="back-button" onClick={() => navigate('/profile')}>
            <ArrowLeft size={20} />
            {t('settings.backToProfile')}
          </button>
          <h1><Shield size={24} /> {t('settings.title')}</h1>
          <p>{t('settings.manageYourSettings')}</p>
        </div>

        {showChangePassword && (
          <ChangePassword onClose={() => setShowChangePassword(false)} />
        )}

        {showTwoFactorSetup && (
          <TwoFactorSetup
            onClose={() => setShowTwoFactorSetup(false)}
            onSuccess={() => {
              setShowTwoFactorSetup(false);
              // Refresh settings to show 2FA as enabled
              window.location.reload();
            }}
          />
        )}

        {showManageBlockedUsers && (
          <ManageBlockedUsers onClose={() => setShowManageBlockedUsers(false)} />
        )}

        {showLoginHistory && (
          <LoginHistory onClose={() => setShowLoginHistory(false)} />
        )}

        <div className="settings-content">
          <div className="settings-section">
            <h2>{t('settings.profileInfo')}</h2>
            <div className="setting-item">
              <div className="setting-info">
                <FileText size={20} />
                <div>
                  <h3>{t('settings.bio')}</h3>
                  <p>{t('settings.bioDesc')}</p>
                </div>
              </div>
              <textarea
                value={settings.bio}
                onChange={(e) => handleSettingChange('bio', e.target.value)}
                placeholder="Tell us about yourself..."
                maxLength={160}
                className="settings-textarea"
              />
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Eye size={20} />
                <div>
                  <h3>{t('settings.profilePicture')}</h3>
                  <p>{t('settings.profilePictureDesc')}</p>
                </div>
              </div>
              <input
                type="url"
                value={settings.profilePicture}
                onChange={(e) => handleSettingChange('profilePicture', e.target.value)}
                placeholder="https://example.com/image.jpg"
                className="settings-input"
              />
            </div>
          </div>

          <div className="settings-section">
            <h2>{t('settings.profileVisibility')}</h2>
            <div className="setting-item">
              <div className="setting-info">
                <Eye size={20} />
                <div>
                  <h3>{t('settings.publicProfile')}</h3>
                  <p>{t('settings.publicProfileDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.isProfilePublic}
                  onChange={(e) => handleSettingChange('isProfilePublic', e.target.checked)}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>

          <div className="settings-section">
            <h2>{t('settings.postPrivacy')}</h2>
            <div className="setting-item">
              <div className="setting-info">
                <FileText size={20} />
                <div>
                  <h3>{t('settings.publicPosts')}</h3>
                  <p>{t('settings.publicPostsDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.isPostsPublic}
                  onChange={(e) => handleSettingChange('isPostsPublic', e.target.checked)}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>

          <div className="settings-section">
            <h2>{t('settings.followerManagement')}</h2>
            <div className="setting-item">
              <div className="setting-info">
                <UserCheck size={20} />
                <div>
                  <h3>{t('settings.requireApproval')}</h3>
                  <p>{t('settings.requireApprovalDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.requireFollowerApproval}
                  onChange={(e) => handleSettingChange('requireFollowerApproval', e.target.checked)}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>

          <div className="settings-section">
            <h2><Bell size={20} /> {t('settings.notifications')}</h2>
            <div className="setting-item">
              <div className="setting-info">
                <Bell size={20} />
                <div>
                  <h3>{t('settings.likes')}</h3>
                  <p>{t('settings.likesDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.notifications?.likes}
                  onChange={(e) => handleSettingChange('notifications', { ...settings.notifications, likes: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Bell size={20} />
                <div>
                  <h3>{t('settings.comments')}</h3>
                  <p>{t('settings.commentsDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.notifications?.comments}
                  onChange={(e) => handleSettingChange('notifications', { ...settings.notifications, comments: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Bell size={20} />
                <div>
                  <h3>{t('settings.follows')}</h3>
                  <p>{t('settings.followsDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.notifications?.follows}
                  onChange={(e) => handleSettingChange('notifications', { ...settings.notifications, follows: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Bell size={20} />
                <div>
                  <h3>{t('settings.newFollowers')}</h3>
                  <p>{t('settings.newFollowersDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.notifications?.newFollowers}
                  onChange={(e) => handleSettingChange('notifications', { ...settings.notifications, newFollowers: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Bell size={20} />
                <div>
                  <h3>{t('settings.newsletter')}</h3>
                  <p>{t('settings.newsletterDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.notifications?.newsletter}
                  onChange={(e) => handleSettingChange('notifications', { ...settings.notifications, newsletter: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>

          <div className="settings-section">
            <h2><Sliders size={20} /> {t('settings.contentPreferences')}</h2>
            <div className="setting-item">
              <div className="setting-info">
                <FileText size={20} />
                <div>
                  <h3>{t('settings.ageRestriction')}</h3>
                  <p>{t('settings.ageRestrictionDesc')}</p>
                </div>
              </div>
              <select
                value={settings.contentPreferences?.ageRestriction || 'all'}
                onChange={(e) => handleSettingChange('contentPreferences', { 
                  ...settings.contentPreferences, 
                  ageRestriction: e.target.value 
                })}
                className="settings-select"
              >
                <option value="all">{t('settings.ageRestrictionAll')}</option>
                <option value="13+">13+</option>
                <option value="16+">16+</option>
                <option value="18+">18+</option>
              </select>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Eye size={20} />
                <div>
                  <h3>{t('settings.contentFilters')}</h3>
                  <p>{t('settings.contentFiltersDesc')}</p>
                </div>
              </div>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Eye size={20} />
                <div>
                  <h3>{t('settings.showMature')}</h3>
                  <p>Allow mature content in your feed.</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.contentPreferences?.contentFilters?.showMature}
                  onChange={(e) => handleSettingChange('contentPreferences', {
                    ...settings.contentPreferences,
                    contentFilters: {
                      ...settings.contentPreferences?.contentFilters,
                      showMature: e.target.checked
                    }
                  })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <EyeOff size={20} />
                <div>
                  <h3>{t('settings.showSensitive')}</h3>
                  <p>Show or hide sensitive media in posts.</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.contentPreferences?.contentFilters?.showSensitive}
                  onChange={(e) => handleSettingChange('contentPreferences', {
                    ...settings.contentPreferences,
                    contentFilters: {
                      ...settings.contentPreferences?.contentFilters,
                      showSensitive: e.target.checked
                    }
                  })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <AlertTriangle size={20} />
                <div>
                  <h3>{t('settings.showViolence')}</h3>
                  <p>Control visibility of violent content.</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.contentPreferences?.contentFilters?.showViolence}
                  onChange={(e) => handleSettingChange('contentPreferences', {
                    ...settings.contentPreferences,
                    contentFilters: {
                      ...settings.contentPreferences?.contentFilters,
                      showViolence: e.target.checked
                    }
                  })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Shield size={20} />
                <div>
                  <h3>{t('settings.showNSFW')}</h3>
                  <p>Allow NSFW posts and media.</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.contentPreferences?.contentFilters?.showNSFW}
                  onChange={(e) => handleSettingChange('contentPreferences', {
                    ...settings.contentPreferences,
                    contentFilters: {
                      ...settings.contentPreferences?.contentFilters,
                      showNSFW: e.target.checked
                    }
                  })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Globe size={20} />
                <div>
                  <h3>{t('settings.languagePreference')}</h3>
                  <p>{t('settings.languagePrefDesc')}</p>
                </div>
              </div>
              <select
                value={settings.contentPreferences?.languagePreference || 'en'}
                onChange={(e) => handleSettingChange('contentPreferences', { 
                  ...settings.contentPreferences, 
                  languagePreference: e.target.value 
                })}
                className="settings-select"
              >
                <option value="en">English</option>
                <option value="es">Espanol (Spanish)</option>
                <option value="fr">Francais (French)</option>
                <option value="de">Deutsch (German)</option>
                <option value="zh">Chinese</option>
                <option value="ja">Japanese</option>
                <option value="ar">Arabic</option>
                <option value="pt">Portugues (Portuguese)</option>
              </select>
            </div>
          </div>

          <div className="settings-section">
            <h2><Lock size={20} /> {t('settings.privacy')}</h2>
            <div className="setting-item">
              <div className="setting-info">
                <Lock size={20} />
                <div>
                  <h3>{t('settings.changePassword')}</h3>
                  <p>{t('settings.changePasswordDesc')}</p>
                </div>
              </div>
              <button
                className="settings-action-btn"
                onClick={() => {
                  const confirmed = window.confirm('Please enter your current password to change it.');
                  if (confirmed) {
                    setShowChangePassword(true);
                  }
                }}
              >
                {t('settings.changePasswordBtn')}
              </button>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Shield size={20} />
                <div>
                  <h3>{t('settings.twoFactor')}</h3>
                  <p>{t('settings.twoFactorDesc')}</p>
                </div>
              </div>
              {settings.twoFactorEnabled ? (
                <button
                  className="settings-action-btn danger"
                  onClick={async () => {
                    const password = prompt('Enter your password to disable 2FA:');
                    if (password) {
                      try {
                        const token = localStorage.getItem('token');
                        const response = await fetch('http://localhost:5000/api/two-factor/disable', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                          },
                          body: JSON.stringify({ password })
                        });

                        if (response.ok) {
                          setSettings(prev => ({ ...prev, twoFactorEnabled: false }));
                          setInitialSettings(prev => ({ ...prev, twoFactorEnabled: false }));
                          alert('2FA disabled successfully');
                        } else {
                          alert('Failed to disable 2FA');
                        }
                      } catch (error) {
                        console.error('Error disabling 2FA:', error);
                        alert('Error disabling 2FA');
                      }
                    }
                  }}
                >
                  Disable 2FA
                </button>
              ) : (
                <button
                  className="settings-action-btn"
                  onClick={() => setShowTwoFactorSetup(true)}
                >
                  {t('settings.enableTwoFactor')}
                </button>
              )}
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <UserX size={20} />
                <div>
                  <h3>{t('settings.blockedUsers')}</h3>
                  <p>{t('settings.blockedUsersDesc')}</p>
                </div>
              </div>
              <button
                className="settings-action-btn"
                onClick={() => setShowManageBlockedUsers(true)}
              >
                Manage Blocked Users
              </button>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <History size={20} />
                <div>
                  <h3>{t('settings.loginHistory')}</h3>
                  <p>{t('settings.loginHistoryDesc')}</p>
                </div>
              </div>
              <button
                className="settings-action-btn"
                onClick={() => setShowLoginHistory(true)}
              >
                View Login History
              </button>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Download size={20} />
                <div>
                  <h3>{t('settings.downloadData')}</h3>
                  <p>{t('settings.downloadDataDesc')}</p>
                </div>
              </div>
              <button
                className="settings-action-btn"
                onClick={handleDownloadData}
                disabled={downloadingData}
              >
                {downloadingData ? t('settings.downloadingData') : t('settings.downloadDataBtn')}
              </button>
            </div>
          </div>

          <div className="settings-section">
            <h2><Moon size={20} /> {t('settings.appearance')}</h2>
            <div className="setting-item">
              <div className="setting-info">
                <Sun size={20} />
                <div>
                  <h3>{t('settings.theme')}</h3>
                  <p>{t('settings.themeDesc')}</p>
                </div>
              </div>
              <select
                value={settings.theme}
                onChange={(e) => handleSettingChange('theme', e.target.value)}
                className="settings-select"
              >
                <option value="light">{t('settings.themeLight')}</option>
                <option value="dark">{t('settings.themeDark')}</option>
                <option value="auto">{t('settings.themeAuto')}</option>
              </select>
            </div>
          </div>

          <div className="settings-section">
            <h2><Share2 size={20} /> {t('settings.dataSharing')}</h2>
            <div className="setting-item">
              <div className="setting-info">
                <BarChart3 size={20} />
                <div>
                  <h3>{t('settings.analyticsTracking')}</h3>
                  <p>{t('settings.analyticsTrackingDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.dataSharing?.analyticsTracking}
                  onChange={(e) => handleSettingChange('dataSharing', { 
                    ...settings.dataSharing, 
                    analyticsTracking: e.target.checked 
                  })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Share2 size={20} />
                <div>
                  <h3>{t('settings.thirdPartyIntegrations')}</h3>
                  <p>{t('settings.thirdPartyIntegrationsDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.dataSharing?.thirdPartyIntegrations}
                  onChange={(e) => handleSettingChange('dataSharing', { 
                    ...settings.dataSharing, 
                    thirdPartyIntegrations: e.target.checked 
                  })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <BarChart3 size={20} />
                <div>
                  <h3>{t('settings.dataUsageAnalytics')}</h3>
                  <p>{t('settings.dataUsageAnalyticsDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.dataSharing?.dataUsageAnalytics}
                  onChange={(e) => handleSettingChange('dataSharing', { 
                    ...settings.dataSharing, 
                    dataUsageAnalytics: e.target.checked 
                  })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Mail size={20} />
                <div>
                  <h3>{t('settings.marketingEmails')}</h3>
                  <p>{t('settings.marketingEmailsDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.dataSharing?.marketingEmails}
                  onChange={(e) => handleSettingChange('dataSharing', { 
                    ...settings.dataSharing, 
                    marketingEmails: e.target.checked 
                  })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="setting-item">
              <div className="setting-info">
                <Search size={20} />
                <div>
                  <h3>{t('settings.researchParticipation')}</h3>
                  <p>{t('settings.researchParticipationDesc')}</p>
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.dataSharing?.researchParticipation}
                  onChange={(e) => handleSettingChange('dataSharing', { 
                    ...settings.dataSharing, 
                    researchParticipation: e.target.checked 
                  })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>

          <div className="settings-actions">
            <button
              className="save-settings-btn"
              onClick={handleSaveSettings}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>

          {/* Account Section */}
          <div className="settings-section logout-section">
            <h2><LogOut size={20} /> {t('settings.account')}</h2>
            <div className="setting-item logout-item">
              <div className="setting-info">
                <AlertTriangle size={20} color="#ff6b6b" />
                <div>
                  <h3>{t('settings.logout')}</h3>
                  <p>{t('settings.logoutDesc')}</p>
                  <small style={{ color: '#888', display: 'block', marginTop: '8px' }}>
                    {t('settings.logoutWarning')}
                  </small>
                </div>
              </div>
              <button
                className="logout-btn"
                onClick={handleLogout}
              >
                <LogOut size={18} />
                {t('settings.logoutBtn')}
              </button>
            </div>
            <div className="setting-item delete-account-item">
              <div className="setting-info">
                <Trash2 size={20} color="#ff4444" />
                <div>
                  <h3>{t('settings.deleteAccount')}</h3>
                  <p>{t('settings.deleteAccountDesc')}</p>
                  <small style={{ color: '#ff6b6b', display: 'block', marginTop: '8px' }}>
                    {t('settings.deleteAccountWarning')}
                  </small>
                </div>
              </div>
              <button
                className="delete-account-btn"
                onClick={handleDeleteAccount}
              >
                <Trash2 size={18} />
                {t('settings.deleteAccountBtn')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


export default Settings;

