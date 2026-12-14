import React, { useState } from 'react';
import { X, Printer, Globe, Building2, ShieldCheck, CheckCircle2, AlertTriangle } from 'lucide-react';

export const BankPresentationModal = ({ isOpen, onClose, data }) => {
  const [lang, setLang] = useState('en'); // 'en' | 'hi'

  if (!isOpen || !data) return null;

  const fmtLakh = (num) => {
    const val = Number(num || 0);
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} Lakh`;
    return `₹${val.toLocaleString('en-IN')}`;
  };

  const fmtNum = (num) => `₹${Number(num || 0).toLocaleString('en-IN')}`;

  const totalAssets =
    Number(data.landPropertyValue || 0) +
    Number(data.machineryAssetValue || 0) +
    Number(data.otherAssetValue || 0) +
    Number(data.fdRdValue || 0);
  const netWorthCalc =
    Number(data.netWorthValue || 0) > 0
      ? Number(data.netWorthValue)
      : Math.max(0, totalAssets - Number(data.totalLiabilities || 0));

  const totalMonthlyHouseholdIncome =
    Number(data.monthlySelfIncome || 0) +
    Math.round(Number(data.businessAnnualIncome || 0) / 12) +
    Number(data.familyOtherIncome || 0);

  const isHi = lang === 'hi';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="bank-presentation-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        zIndex: 200,
        overflowY: 'auto',
        padding: '24px 16px'
      }}
    >
      {/* Top Action Bar (hidden during print) */}
      <div
        className="no-print"
        style={{
          maxWidth: '920px',
          margin: '0 auto 14px',
          background: '#002970',
          color: '#FFFFFF',
          borderRadius: '12px',
          padding: '12px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.2)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Building2 size={20} color="#00BAF2" />
          <div>
            <div style={{ fontWeight: 800, fontSize: '15px' }}>
              Bank Presentation &amp; Loan Eligibility Report (11-Chapter Brief)
            </div>
            <div style={{ fontSize: '12px', color: '#7DD3FC' }}>
              Prepared by Digital Udyog Seva for {data.preferredBank || 'Bank Credit Assessment'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => setLang(isHi ? 'en' : 'hi')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.25)',
              background: 'rgba(255,255,255,0.1)',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <Globe size={14} />
            {isHi ? 'Switch to English' : 'हिंदी में देखें (Hindi)'}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              background: '#00BAF2',
              color: '#002970',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer'
            }}
          >
            <Printer size={15} />
            Print / Save Bank PDF
          </button>

          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px',
              borderRadius: '8px',
              border: 'none',
              background: 'rgba(255,255,255,0.14)',
              color: '#FFFFFF',
              cursor: 'pointer'
            }}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* A4 PRINTABLE PRESENTATION DOCUMENT */}
      <div
        id="bank-presentation-sheet"
        style={{
          maxWidth: '920px',
          margin: '0 auto',
          background: '#FFFFFF',
          color: '#0F172A',
          borderRadius: '12px',
          padding: '40px 44px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.25)',
          lineHeight: 1.6,
          fontSize: '13.5px'
        }}
      >
        {/* COVER HEADER */}
        <div style={{ borderBottom: '3px solid #002970', paddingBottom: '18px', marginBottom: '24px' }}>
          <div style={{ fontSize: '20px', fontWeight: 900, color: '#002970', letterSpacing: '0.4px' }}>
            DIGITAL UDYOG SEVA
          </div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#008BCB', marginBottom: '14px' }}>
            {isHi
              ? '(ऋण पात्रता रिपोर्ट एवं विस्तृत परियोजना प्रस्तुति — बैंक मूल्यांकन हेतु)'
              : '(LOAN ELIGIBILITY REPORT & DETAILED BANK PRESENTATION BRIEF)'}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 24px', fontSize: '13px', background: '#F8FAFC', padding: '14px 16px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
            <div><strong>{isHi ? 'प्रस्तावित परियोजना:' : 'Project:'}</strong> {data.proposedProjectTitle || `${data.industrySector} (${data.activityType})`}</div>
            <div><strong>{isHi ? 'बैंक ऋण प्रस्ताव:' : 'Bank Loan Proposal:'}</strong> {fmtNum(data.bankTermLoanAmount)}</div>
            <div><strong>{isHi ? 'आवेदक:' : 'Applicant:'}</strong> {data.customerName}</div>
            <div><strong>{isHi ? 'मौजूदा फर्म:' : 'Existing Firm:'}</strong> {data.firmName || data.customerName}</div>
            <div><strong>{isHi ? 'व्यवसाय स्थान:' : 'Location:'}</strong> {data.applicantDistrict}, {data.applicantState} ({data.premisesType})</div>
            <div><strong>{isHi ? 'लक्षित बैंक:' : 'Target Bank:'}</strong> {data.preferredBank}</div>
            <div><strong>{isHi ? 'रिपोर्ट तैयारकर्ता:' : 'Prepared By:'}</strong> DIGITAL UDYOG SEVA</div>
            <div><strong>{isHi ? 'स्कोरकार्ड ग्रेड:' : 'Viability Score:'}</strong> {data.totalScorecardPoints} / 100</div>
          </div>
        </div>

        {/* CHAPTER 1 */}
        <section style={{ marginBottom: '22px' }}>
          <h2 style={chapterHeadingStyle}>
            {isHi ? 'CHAPTER 1 – कार्यकारी सारांश (EXECUTIVE SUMMARY)' : 'CHAPTER 1 – EXECUTIVE SUMMARY'}
          </h2>
          <p>
            {isHi
              ? `${data.customerName} (${data.firmName || data.customerName}) द्वारा ${data.applicantDistrict}, ${data.applicantState} में ${data.industrySector} (${data.activityType}) क्षेत्र के अंतर्गत ${data.projectNature === 'Existing Expansion' ? 'मौजूदा व्यवसाय के विस्तार' : 'नवीन उद्यम स्थापना'} हेतु कुल ${fmtLakh(data.totalProjectCost)} की परियोजना लागत के लिए ${fmtLakh(data.bankTermLoanAmount)} का बैंक ऋण प्रस्ताव प्रस्तुत किया जा रहा है।`
              : `${data.customerName} (Firm: ${data.firmName || data.customerName}) operates in the ${data.industrySector} (${data.activityType}) sector at ${data.applicantDistrict}, ${data.applicantState}. This presentation outlines a ${data.projectNature === 'Existing Expansion' ? 'business expansion' : 'new enterprise setup'} proposal with a total project outlay of ${fmtLakh(data.totalProjectCost)} and a proposed bank credit facility of ${fmtLakh(data.bankTermLoanAmount)}.`}
          </p>
          <table style={tableStyle}>
            <tbody>
              <tr><td style={tdLabelStyle}>{isHi ? 'आवेदक एवं आयु' : 'Applicant & Age'}</td><td style={tdValStyle}>{data.customerName} ({data.applicantAge} {isHi ? 'वर्ष' : 'Years'})</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'मौजूदा निवेश' : 'Existing Working Investment'}</td><td style={tdValStyle}>{fmtLakh(data.existingInvestment)}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'अनुमानित नेट वर्थ' : 'Estimated Net Worth'}</td><td style={tdValStyle}>{fmtLakh(netWorthCalc)}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'CIBIL स्कोर एवं स्थिति' : 'CIBIL Score & DPD'}</td><td style={tdValStyle}>{data.exactCibilScore} ({data.cibilScoreBand}) • DPD/Settlement: {data.anyDpdSettlement}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'ITR एवं GST स्थिति' : 'ITR & GST Filing'}</td><td style={tdValStyle}>ITR: {data.itrYearsFiled} • GST: {data.gstFiledStatus}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'प्रस्तावित सुरक्षा (Collateral)' : 'Collateral / Guarantee'}</td><td style={tdValStyle}>{data.collateralOffered} ({fmtLakh(data.collateralValue)})</td></tr>
            </tbody>
          </table>
        </section>

        {/* CHAPTER 2 */}
        <section style={{ marginBottom: '22px' }}>
          <h2 style={chapterHeadingStyle}>
            {isHi ? 'CHAPTER 2 – आवेदक का व्यक्तिगत एवं व्यावसायिक परिचय' : 'CHAPTER 2 – APPLICANT PROFILE & PERSONAL BACKGROUND'}
          </h2>
          <table style={tableStyle}>
            <tbody>
              <tr><td style={tdLabelStyle}>{isHi ? 'पूरा नाम / पिता-पति' : 'Applicant / Guardian'}</td><td style={tdValStyle}>{data.customerName} {data.guardianName ? `(S/o / W/o ${data.guardianName})` : ''}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'संपर्क एवं ईमेल' : 'Mobile, WhatsApp & Email'}</td><td style={tdValStyle}>{data.applicantMobile}{data.whatsappNo ? ` / WA: ${data.whatsappNo}` : ''} • {data.applicantEmail || 'On Record'}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'सामाजिक श्रेणी एवं लिंग' : 'Category & Gender'}</td><td style={tdValStyle}>{data.socialCategory} • {data.applicantGender}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'शैक्षणिक योग्यता' : 'Educational Qualification'}</td><td style={tdValStyle}>{data.educationLevel}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'आश्रित परिवार सदस्य (Dependents)' : 'Family Dependents'}</td><td style={tdValStyle}>{data.dependentsCount} {isHi ? 'सदस्य' : 'Members'} (Household Size: {data.familyMembersCount})</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'पूर्व व्यावसायिक अनुभव' : 'Past Business Experience'}</td><td style={tdValStyle}>{data.pastExperienceYears}</td></tr>
            </tbody>
          </table>
        </section>

        {/* CHAPTER 3 & 4 */}
        <section style={{ marginBottom: '22px' }}>
          <h2 style={chapterHeadingStyle}>
            {isHi ? 'CHAPTER 3 & 4 – मौजूदा व्यवसाय विश्लेषण एवं प्रस्तावित परियोजना' : 'CHAPTER 3 & 4 – EXISTING BUSINESS ANALYSIS & PROPOSED PROJECT'}
          </h2>
          <p>
            <strong>{isHi ? 'फर्म एवं स्वामित्व:' : 'Constitution & Premises:'}</strong> {data.constitution} • {data.premisesType} Premises at {data.businessAddress || `${data.applicantDistrict}, ${data.applicantState}`}.{' '}
            {data.alreadyBusinessActivity ? `Existing Activity: ${data.alreadyBusinessActivity}. ` : ''}
            {Number(data.existingInvestment) > 0
              ? (isHi ? `वर्तमान व्यवसाय में लगभग ${fmtLakh(data.existingInvestment)} का निवेश पहले से कार्यशील है।` : `An existing investment of ${fmtLakh(data.existingInvestment)} is already deployed in working operations.`)
              : (isHi ? 'यह एक नवीन स्टार्टअप / प्रथम-पीढ़ी उद्यम प्रस्ताव है।' : 'This is a structured new enterprise / startup project.')}
            {data.pastSubsidyAvailed ? ` Past Subsidy (5 Yrs): ${data.pastSubsidyAvailed}.` : ''}
          </p>
          <p>
            <strong>{isHi ? 'प्रस्तावित गतिविधि:' : 'Proposed Activity:'}</strong> {data.proposedProjectTitle || data.industrySector} — {isHi ? `अनुमानित वार्षिक टर्नओवर ${fmtLakh(data.expectedAnnualTurnover)} एवं शुद्ध लाभ मार्जिन ${data.expectedNetProfitMargin}% है।` : `Projected annual turnover is ${fmtLakh(data.expectedAnnualTurnover)} with an estimated net margin of ${data.expectedNetProfitMargin}%.`}
          </p>
        </section>

        {/* CHAPTER 5 & 6 */}
        <section style={{ marginBottom: '22px' }}>
          <h2 style={chapterHeadingStyle}>
            {isHi ? 'CHAPTER 5 & 6 – बाजार संभावना, स्थान लाभ एवं इंफ्रास्ट्रक्चर' : 'CHAPTER 5 & 6 – MARKET POTENTIAL, LOCATION ADVANTAGE & INFRASTRUCTURE'}
          </h2>
          <table style={tableStyle}>
            <tbody>
              <tr>
                <td style={tdLabelStyle}>{isHi ? 'स्थान का रणनीतिक लाभ (Location Advantage)' : 'Location Advantage'}</td>
                <td style={tdValStyle}>{data.locationAdvantage || `${data.applicantDistrict} (${data.locationType} Commercial Hub)`}</td>
              </tr>
              <tr>
                <td style={tdLabelStyle}>{isHi ? 'मार्केटिंग टाई-अप / अनुबंध (Tie-ups)' : 'Market Tie-ups / Agency Contracts'}</td>
                <td style={tdValStyle}>{data.marketTieups === 'Yes' ? `Yes — ${data.marketTieupDetails || 'Active B2B/Vendor supply tie-ups'}` : 'Direct Retail & Local Commercial Market'}</td>
              </tr>
              <tr>
                <td style={tdLabelStyle}>{isHi ? 'परिसर की स्थिति' : 'Premises Status'}</td>
                <td style={tdValStyle}>{data.premisesType} ({data.locationType} Zone)</td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* CHAPTER 7 & 8 */}
        <section style={{ marginBottom: '22px' }}>
          <h2 style={chapterHeadingStyle}>
            {isHi ? 'CHAPTER 7 & 8 – परियोजना लागत, वित्त व्यवस्था एवं संचालन मॉडल' : 'CHAPTER 7 & 8 – PROJECT COST, MEANS OF FINANCE & OPERATING MODEL'}
          </h2>
          <table style={tableStyle}>
            <thead>
              <tr style={{ background: '#EFF6FF' }}>
                <th style={thStyle}>{isHi ? 'परियोजना घटक' : 'Cost Component'}</th>
                <th style={thStyle}>{isHi ? 'राशि (₹)' : 'Amount (₹)'}</th>
                <th style={thStyle}>{isHi ? 'वित्त व्यवस्था' : 'Means of Finance'}</th>
                <th style={thStyle}>{isHi ? 'राशि (₹)' : 'Amount (₹)'}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tdValStyle}>{isHi ? 'मशीनरी एवं उपकरण' : 'Machinery & Equipment'}</td>
                <td style={tdValStyle}>{fmtNum(data.machineryCost)}</td>
                <td style={tdValStyle}>{isHi ? 'प्रस्तावित बैंक ऋण' : 'Proposed Bank Term Loan'}</td>
                <td style={tdValStyle}>{fmtNum(data.bankTermLoanAmount)}</td>
              </tr>
              <tr>
                <td style={tdValStyle}>{isHi ? 'शेड / सिविल निर्माण' : 'Building / Shed / Setup'}</td>
                <td style={tdValStyle}>{fmtNum(data.buildingCost)}</td>
                <td style={tdValStyle}>{isHi ? 'प्रवर्तक स्वयं का योगदान' : 'Promoter Margin Contribution'}</td>
                <td style={tdValStyle}>{fmtNum(data.promoterContributionAmount)} ({data.promoterContributionPercent}%)</td>
              </tr>
              <tr>
                <td style={tdValStyle}>{isHi ? 'कार्यशील पूंजी (Working Capital)' : 'Working Capital'}</td>
                <td style={tdValStyle}>{fmtNum(data.workingCapital)}</td>
                <td style={tdValStyle}>{isHi ? 'लक्षित सरकारी सब्सिडी (यदि लागू)' : 'Eligible Subsidy (If Applicable)'}</td>
                <td style={tdValStyle}>{fmtNum(data.pmegpSubsidyAmount)} ({data.pmegpSubsidyPercent}%)</td>
              </tr>
              <tr style={{ fontWeight: 800, background: '#F8FAFC' }}>
                <td style={tdValStyle}>{isHi ? 'कुल परियोजना लागत' : 'Total Project Cost'}</td>
                <td style={tdValStyle}>{fmtNum(data.totalProjectCost)}</td>
                <td style={tdValStyle}>{isHi ? 'अपेक्षित DSCR अनुपात' : 'Projected DSCR Ratio'}</td>
                <td style={tdValStyle}>{data.dscrRatio}x</td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* CHAPTER 9 */}
        <section style={{ marginBottom: '22px' }}>
          <h2 style={chapterHeadingStyle}>
            {isHi ? 'CHAPTER 9 – वित्तीय प्रोफ़ाइल, आय प्रमाण एवं पुनर्भुगतान क्षमता' : 'CHAPTER 9 – FINANCIAL PROFILE, INCOME PROOF & REPAYMENT CAPACITY'}
          </h2>
          <table style={tableStyle}>
            <tbody>
              <tr><td style={tdLabelStyle}>{isHi ? 'बैंक खाता विवरण' : 'Primary Bank Accounts'}</td><td style={tdValStyle}>{data.bankAccountDetails || data.preferredBank}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'पिछला / वर्तमान ऋण स्थिति' : 'Existing / Past Loan Status'}</td><td style={tdValStyle}>{data.hasExistingLoan} {(data.hasExistingLoan === 'Yes' || Number(data.pastLoanAmount || data.existingLoanAmount) > 0) ? `(Past/Existing: ${fmtNum(data.pastLoanAmount || data.existingLoanAmount)}, Status: ${data.loanRepaymentStatus}${data.presentLoanDetails ? `, Details: ${data.presentLoanDetails}` : ''}, EMI: ${fmtNum(data.currentMonthlyEmi)}/mo)` : '(Zero Active Debt)'}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'ITR एवं नवीनतम टर्नओवर' : 'ITR History & Latest Turnover'}</td><td style={tdValStyle}>ITR: {data.itrYearsFiled} • Latest Turnover: {fmtLakh(data.latestTurnover)} • GST: {data.gstFiledStatus}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'मासिक स्वयं की आय (Self Income)' : 'Monthly Self Income'}</td><td style={tdValStyle}>{fmtNum(data.monthlySelfIncome)} / month</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'वार्षिक व्यवसाय आय' : 'Annual Business Income'}</td><td style={tdValStyle}>{fmtNum(data.businessAnnualIncome)} / year</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'परिवार / अन्य आय (Other Income)' : 'Family / Other Supporting Income'}</td><td style={tdValStyle}>{fmtNum(data.familyOtherIncome)} / month {data.familyIncomeSource ? `(${data.familyIncomeSource})` : ''}</td></tr>
              <tr style={{ background: '#F0FDF4', fontWeight: 700 }}><td style={tdLabelStyle}>{isHi ? 'कुल अनुमानित मासिक पारिवारिक आय' : 'Total Estimated Monthly Household Cashflow'}</td><td style={tdValStyle}>{fmtNum(totalMonthlyHouseholdIncome)} / month</td></tr>
            </tbody>
          </table>
        </section>

        {/* CHAPTER 10 */}
        <section style={{ marginBottom: '22px' }}>
          <h2 style={chapterHeadingStyle}>
            {isHi ? 'CHAPTER 10 – कोलैटरल सुरक्षा एवं संपत्ति विवरण (ASSETS & COLLATERAL)' : 'CHAPTER 10 – COLLATERAL SECURITY & ASSET POSITION'}
          </h2>
          <table style={tableStyle}>
            <tbody>
              <tr><td style={tdLabelStyle}>{isHi ? 'भूमि / भवन संपत्ति मूल्य' : 'Land / Property Value'}</td><td style={tdValStyle}>{fmtLakh(data.landPropertyValue)} {data.collateralDetails ? `(${data.collateralDetails})` : ''}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'मशीनरी एवं उपकरण संपत्ति' : 'Machinery & Plant Assets'}</td><td style={tdValStyle}>{fmtLakh(data.machineryAssetValue)}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'फर्नीचर, कंप्यूटर, स्टॉक एवं अन्य' : 'Furniture, Computer, Stock & Other'}</td><td style={tdValStyle}>{fmtLakh(data.otherAssetValue)}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'FD / RD / बीमा / KCC' : 'FD / RD / Insurance / KCC'}</td><td style={tdValStyle}>{fmtLakh(data.fdRdValue)} {data.fdInsuranceDetails ? `(${data.fdInsuranceDetails})` : ''}</td></tr>
              <tr><td style={tdLabelStyle}>{isHi ? 'कुल देनदारियाँ (Liabilities)' : 'Total Liabilities'}</td><td style={tdValStyle}>{fmtLakh(data.totalLiabilities)}</td></tr>
              <tr style={{ background: '#EFF6FF', fontWeight: 800 }}><td style={tdLabelStyle}>{isHi ? 'शुद्ध संपत्ति (Net Worth)' : 'Reported / Computed Net Worth'}</td><td style={tdValStyle}>{fmtLakh(netWorthCalc)}</td></tr>
            </tbody>
          </table>
        </section>

        {/* CHAPTER 11 */}
        <section style={{ marginBottom: '22px' }}>
          <h2 style={chapterHeadingStyle}>
            {isHi ? 'CHAPTER 11 – क्रेडिट मूल्यांकन, जोखिम प्रबंधन एवं फील्ड टिप्पणी' : 'CHAPTER 11 – CREDIT PROFILE, RISK MANAGEMENT & FIELD NOTES'}
          </h2>
          <p>
            <strong>{isHi ? 'परिवार एवं पुनर्भुगतान विश्लेषण:' : 'Household Dependency & Repayment Cushion:'}</strong>{' '}
            {isHi
              ? `आवेदक के ऊपर ${data.dependentsCount} आश्रित सदस्य हैं। ${data.pastExperienceYears} के व्यावसायिक अनुभव और ₹${Number(totalMonthlyHouseholdIncome).toLocaleString('en-IN')}/माह की संयुक्त पारिवारिक आय के आधार पर बैंक घरेलू खर्च घटाकर ऋण EMI क्षमता का आकलन कर सकता है।`
              : `With ${data.dependentsCount} dependent family members, ${data.educationLevel} qualification, and ${data.pastExperienceYears} business experience, the applicant's combined monthly household cashflow of ${fmtNum(totalMonthlyHouseholdIncome)} provides measurable debt-servicing capacity after standard household deductions.`}
          </p>
          {data.consultantNotes && (
            <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '8px', padding: '12px 14px', marginTop: '10px' }}>
              <strong style={{ color: '#92400E', display: 'block', marginBottom: '4px' }}>
                {isHi ? 'सलाहकार की विशेष फील्ड टिप्पणी (Consultant Notes):' : 'Consultant Field Observations:'}
              </strong>
              <div style={{ whiteSpace: 'pre-line', color: '#78350F', fontSize: '12.5px' }}>{data.consultantNotes}</div>
            </div>
          )}
        </section>

        {/* FINAL RECOMMENDATION & DISCLAIMER */}
        <section style={{ background: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '10px', padding: '16px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#002970', fontWeight: 800, fontSize: '15px', marginBottom: '8px' }}>
            <ShieldCheck size={18} color="#16A34A" />
            {isHi ? 'अंतिम पात्रता आकलन एवं बैंक अनुशंसा' : 'FINAL ELIGIBILITY OBSERVATION & BANK RECOMMENDATION'}
          </div>
          <p style={{ margin: '0 0 10px 0' }}>
            {isHi
              ? `उपलब्ध दस्तावेज़ों, CIBIL (${data.exactCibilScore}), आय विवरण एवं ${fmtLakh(netWorthCalc)} की नेट वर्थ के आधार पर ${data.customerName} का ₹${Number(data.bankTermLoanAmount).toLocaleString('en-IN')} का ऋण प्रस्ताव बैंक द्वारा व्यावसायिक व्यवहार्यता एवं KYC/Legal सत्यापन के अधीन विचारणीय है। (स्कोरकार्ड रेटिंग: ${data.totalScorecardPoints}/100 — ${data.riskBand})`
              : `Based on the applicant's CIBIL profile (${data.exactCibilScore}), combined household & business cashflows, ${data.pastExperienceYears} experience, and net worth of ${fmtLakh(netWorthCalc)}, the proposed credit facility of ${fmtNum(data.bankTermLoanAmount)} for ${data.customerName} is recommended for bank appraisal subject to standard Legal, Technical, and Bank Statement verification. (Underwriting Score: ${data.totalScorecardPoints}/100 — ${data.riskBand})`}
          </p>
          <div style={{ fontSize: '11.5px', color: '#64748B', borderTop: '1px solid #E2E8F0', paddingTop: '8px' }}>
            <strong>{isHi ? 'अस्वीकरण:' : 'Disclaimer:'}</strong>{' '}
            {isHi
              ? 'यह प्रस्तुति आवेदक द्वारा उपलब्ध कराई गई जानकारी पर आधारित है। अंतिम ऋण स्वीकृति, ब्याज दर एवं शर्तें संबंधित बैंक के विवेकाधिकार पर निर्भर करेंगी।'
              : 'This presentation brief is prepared by Digital Udyog Seva based on information and documents declared by the applicant. Final credit sanction, interest rate, and collateral acceptance rest solely with the lending bank/financial institution.'}
          </div>
        </section>
      </div>

      {/* Print-specific CSS */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #bank-presentation-sheet, #bank-presentation-sheet * { visibility: visible !important; }
          #bank-presentation-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            box-shadow: none !important;
            padding: 16px !important;
          }
          .no-print { display: none !important; }
        }
      `}</style>
    </div>
  );
};

const chapterHeadingStyle = {
  fontSize: '14.5px',
  fontWeight: 800,
  color: '#002970',
  borderBottom: '1.5px solid #CBD5E1',
  paddingBottom: '5px',
  marginBottom: '10px',
  textTransform: 'uppercase'
};

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  marginTop: '8px',
  fontSize: '12.5px'
};

const thStyle = {
  textAlign: 'left',
  padding: '8px 10px',
  border: '1px solid #CBD5E1',
  color: '#002970',
  fontWeight: 700
};

const tdLabelStyle = {
  width: '38%',
  padding: '7px 10px',
  border: '1px solid #E2E8F0',
  background: '#F8FAFC',
  fontWeight: 700,
  color: '#334155'
};

const tdValStyle = {
  padding: '7px 10px',
  border: '1px solid #E2E8F0',
  color: '#0F172A'
};
