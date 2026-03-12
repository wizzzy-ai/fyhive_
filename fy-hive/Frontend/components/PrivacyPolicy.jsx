import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../src/LanguageContext.jsx';
import Navbar from './Navbar.jsx';
import './PrivacyPolicy.css';

const PrivacyPolicy = () => {
  const { t } = useLanguage();
  return (
    <div className="landing-page">
      <Navbar />
      <div className="privacy-policy-container">
        <div className="privacy-policy-content">
          <div className="privacy-policy-header">
            <Link to="/" className="back-button">
              ← {t('common.back')} {t('home.title')}
            </Link>
            <h1>{t('privacy.title')}</h1>
            <p className="last-updated">Last updated: {new Date().toLocaleDateString()}</p>
          </div>

          <section>
            <h2>1. {t('privacy.introduction')}</h2>
            <p>{t('privacy.introductionContent')}</p>
          </section>

          <section>
            <h2>2. {t('privacy.dataCollection')}</h2>
            <h3>{t('privacy.dataProvided')}</h3>
            <ul>
              <li>{t('privacy.accountInfo')}</li>
              <li>{t('privacy.profileInfo')}</li>
              <li>{t('privacy.contentInfo')}</li>
              <li>{t('privacy.communications')}</li>
            </ul>

            <h3>{t('privacy.dataAutomatic')}</h3>
            <ul>
              <li>{t('privacy.deviceInfo')}</li>
              <li>{t('privacy.usageData')}</li>
              <li>{t('privacy.locationData')}</li>
              <li>{t('privacy.cookies')}</li>
            </ul>
          </section>

          <section>
            <h2>3. {t('privacy.dataUsage')}</h2>
            <p>{t('privacy.usageIntro')}:</p>
            <ul>
              <li>{t('privacy.provideServices')}</li>
              <li>{t('privacy.personalizeExp')}</li>
              <li>{t('privacy.communicateServices')}</li>
              <li>{t('privacy.improveFeatures')}</li>
              <li>{t('privacy.ensureSafety')}</li>
              <li>{t('privacy.complianceLegal')}</li>
            </ul>
          </section>

          <section>
            <h2>4. {t('privacy.dataSharingTitle')}</h2>
            <p>{t('privacy.sharingIntro')}:</p>
            <ul>
              <li>{t('privacy.withConsent')}</li>
              <li>{t('privacy.complianceObl')}</li>
              <li>{t('privacy.protectRights')}</li>
              <li>{t('privacy.businessTransfer')}</li>
              <li>{t('privacy.serviceProviders')}</li>
            </ul>
            <p>{t('privacy.noSell')}</p>
          </section>

          <section>
            <h2>5. {t('privacy.dataSecurity')}</h2>
            <p>{t('privacy.dataSecurityContent')}</p>
          </section>

          <section>
            <h2>6. {t('privacy.yourRightsChoices')}</h2>
            <p>{t('privacy.youHaveRight')}</p>
            <ul>
              <li>{t('privacy.accessUpdate')}</li>
              <li>{t('privacy.deleteAccount')}</li>
              <li>{t('privacy.optOutMarketing')}</li>
              <li>{t('privacy.requestDataPortability')}</li>
              <li>{t('privacy.objectProcessing')}</li>
            </ul>
          </section>

          <section>
            <h2>7. {t('privacy.cookiesTrackingTitle')}</h2>
            <p>{t('privacy.cookiesTrackingContent')}</p>
          </section>

          <section>
            <h2>8. {t('privacy.thirdPartyServices')}</h2>
            <p>{t('privacy.thirdPartyContent')}</p>
          </section>

          <section>
            <h2>9. {t('privacy.childrenPrivacy')}</h2>
            <p>{t('privacy.childrenPrivacyContent')}</p>
          </section>

          <section>
            <h2>10. {t('privacy.internationalTransfers')}</h2>
            <p>{t('privacy.internationalTransfersContent')}</p>
          </section>

          <section>
            <h2>11. {t('privacy.changesPolicy')}</h2>
            <p>{t('privacy.changesPolicyContent')}</p>
          </section>

          <section>
            <h2>12. {t('privacy.contactSection')}</h2>
            <p>{t('privacy.contactContent')}</p>
            <p>{t('privacy.contactEmail')}</p>
            <p>{t('privacy.contactAddress')}</p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
