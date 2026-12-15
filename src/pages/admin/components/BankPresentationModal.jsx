import React, { useState } from 'react';
import { X, Printer, Globe, Building2 } from 'lucide-react';

export const BankPresentationModal = ({ isOpen, onClose, data }) => {
  const [lang, setLang] = useState('hi'); // Default 'hi' matching reference PDF

  if (!isOpen || !data) return null;

  const fmtLakh = (num) => {
    const val = Number(num || 0);
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} करोड़`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} लाख`;
    return `₹${val.toLocaleString('en-IN')}`;
  };

  const fmtLakhEn = (num) => {
    const val = Number(num || 0);
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} Lakh`;
    return `₹${val.toLocaleString('en-IN')}`;
  };

  const fmtNum = (num) => `₹${Number(num || 0).toLocaleString('en-IN')}`;

  const totalCost = Number(data.totalProjectCost || 0);
  const bankLoan = Number(data.bankTermLoanAmount || 0);
  const ownShare = Number(data.promoterContributionAmount || 0);
  const bankPct = totalCost > 0 ? Math.round((bankLoan / totalCost) * 100) : 90;
  const ownPct = totalCost > 0 ? Math.round((ownShare / totalCost) * 100) : 10;

  const totalAssets =
    Number(data.landPropertyValue || 0) +
    Number(data.machineryAssetValue || 0) +
    Number(data.otherAssetValue || 0) +
    Number(data.fdRdValue || 0);
  const netWorthCalc =
    Number(data.netWorthValue || 0) > 0
      ? Number(data.netWorthValue)
      : Math.max(0, totalAssets - Number(data.totalLiabilities || 0));

  const annualTurnover = Number(data.latestTurnover || data.expectedAnnualTurnover || 0);
  const annualBizProfit = Number(data.businessAnnualIncome || 0);
  const monthlyBizProfit = Math.round(annualBizProfit / 12);
  const monthlySelf = Number(data.monthlySelfIncome || 0);
  const monthlyFamily = Number(data.familyOtherIncome || 0);
  const totalGrossAnnual = annualBizProfit + (monthlySelf + monthlyFamily) * 12;
  const totalMonthlyHouseholdIncome = monthlySelf + monthlyBizProfit + monthlyFamily;

  const isHi = lang === 'hi';
  const fL = isHi ? fmtLakh : fmtLakhEn;
  const schemeTitle = (data.targetScheme && !data.targetScheme.includes('All Schemes'))
    ? data.targetScheme
    : 'PMEGP / MUDRA / MSME BUSINESS LOAN SCHEME';

  const handlePrint = () => window.print();

  return (
    <div
      className="bank-presentation-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.72)',
        zIndex: 200,
        overflowY: 'auto',
        padding: '24px 16px'
      }}
    >
      {/* Top Action Bar */}
      <div
        className="no-print"
        style={{
          maxWidth: '880px',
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
              Final Loan Eligibility Report &amp; Bank Brief
            </div>
            <div style={{ fontSize: '12px', color: '#7DD3FC' }}>
              Prepared by Digital Udyog Seva • {data.preferredBank || 'Bank Credit Appraisal'}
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

      {/* A4 PRINTABLE DOCUMENT */}
      <div
        id="bank-presentation-sheet"
        style={{
          maxWidth: '880px',
          margin: '0 auto',
          background: '#FFFFFF',
          color: '#111827',
          borderRadius: '8px',
          padding: '44px 52px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.25)',
          lineHeight: 1.7,
          fontSize: '14px',
          fontFamily: "'Noto Sans Devanagari', 'Plus Jakarta Sans', sans-serif"
        }}
      >
        {/* ================================================================ */}
        {/* PART 1: FINAL LOAN ELIGIBILITY REPORT                            */}
        {/* ================================================================ */}
        <div style={{ marginBottom: '26px' }}>
          <div style={{ fontSize: '26px', fontWeight: 900, color: '#DC2626', letterSpacing: '0.5px', marginBottom: '6px' }}>
            DIGITAL UDYOG SEVA
          </div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#111827', borderBottom: '2px solid #111827', paddingBottom: '6px', marginBottom: '14px' }}>
            {isHi ? 'FINAL LOAN ELIGIBILITY REPORT' : 'FINAL LOAN ELIGIBILITY REPORT'}
          </div>

          <div style={{ fontSize: '14px', lineHeight: 1.85, marginBottom: '16px' }}>
            <div><strong>{isHi ? 'आवेदक / आवेदिका का नाम:' : 'Applicant Name:'}</strong> {data.customerName || '-'}</div>
            {data.guardianName && <div><strong>{isHi ? 'पिता / पति का नाम:' : 'Guardian / Spouse Name:'}</strong> {data.guardianName}</div>}
            <div><strong>{isHi ? 'प्रस्तावित परियोजना लागत:' : 'Proposed Project Cost:'}</strong> {fmtNum(totalCost)}/-</div>
            <div><strong>{isHi ? 'प्रस्तावित बैंक ऋण:' : 'Proposed Bank Loan:'}</strong> {fmtNum(bankLoan)}/-</div>
            <div><strong>{isHi ? 'स्वयं का अंशदान:' : 'Own Contribution:'}</strong> {fmtNum(ownShare)}/-</div>
            <div><strong>Prepared by :</strong> {isHi ? 'डिजिटल उद्योग सेवा' : 'Digital Udyog Seva'}</div>
          </div>

          <div style={{ borderTop: '1px solid #9CA3AF', paddingTop: '12px', fontWeight: 800, fontSize: '14.5px', color: '#111827', textTransform: 'uppercase' }}>
            ELIGIBLE FOR SCHEME - {schemeTitle}
          </div>
        </div>

        {/* Section 1 */}
        <section style={secStyle}>
          <h3 style={h3Style}>{isHi ? '1. आवेदक / आवेदिका का व्यक्तिगत विवरण' : '1. Applicant Personal Profile'}</h3>
          <table style={cleanTableStyle}>
            <thead>
              <tr>
                <th style={cleanThStyle}>{isHi ? 'विवरण' : 'Particulars'}</th>
                <th style={cleanThStyle}>{isHi ? 'जानकारी' : 'Details'}</th>
              </tr>
            </thead>
            <tbody>
              <tr><td style={cleanTdStyle}>{isHi ? 'आवेदक का नाम' : 'Applicant Name'}</td><td style={cleanTdStyle}>{data.customerName || '-'}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'आयु एवं लिंग' : 'Age & Gender'}</td><td style={cleanTdStyle}>{data.applicantAge} {isHi ? 'वर्ष' : 'Years'} • {data.applicantGender}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'सामाजिक श्रेणी' : 'Social Category'}</td><td style={cleanTdStyle}>{data.socialCategory}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'मोबाइल / व्हाट्सएप' : 'Mobile / WhatsApp'}</td><td style={cleanTdStyle}>{data.applicantMobile}{data.whatsappNo ? ` / ${data.whatsappNo}` : ''}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'सिबिल स्कोर' : 'CIBIL Score'}</td><td style={cleanTdStyle}>{data.exactCibilScore || 'N/A'} ({isHi ? 'आवेदन स्कोर कार्ड अनुसार' : 'As per application scorecard'})</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'बैंक खाता' : 'Bank Account'}</td><td style={cleanTdStyle}>{data.bankAccountDetails || data.preferredBank}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'पूर्व ऋण' : 'Past Loan'}</td><td style={cleanTdStyle}>{data.hasExistingLoan === 'Yes' ? `${fmtNum(data.pastLoanAmount || data.existingLoanAmount)} (${data.loanRepaymentStatus})` : (isHi ? 'नहीं (आवेदन विवरण अनुसार)' : 'No (As per declaration)')}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'परिवार के आश्रित सदस्य' : 'Family Dependents'}</td><td style={cleanTdStyle}>{data.dependentsCount} {isHi ? 'सदस्य' : 'Members'}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'फर्म / व्यवसाय का नाम' : 'Firm / Business Name'}</td><td style={cleanTdStyle}>{data.firmName || '-'}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'व्यवसाय का स्थान' : 'Business Location'}</td><td style={cleanTdStyle}>{data.businessAddress || `${data.applicantDistrict}, ${data.applicantState}`}</td></tr>
            </tbody>
          </table>
        </section>

        {/* Section 2 */}
        <section style={secStyle}>
          <h3 style={h3Style}>{isHi ? '2. प्रस्तावित ऋण का विवरण' : '2. Proposed Loan Structure'}</h3>
          <p>{isHi ? 'आवेदक द्वारा व्यावसायिक परियोजना के लिए बैंक से वित्तीय सहायता प्राप्त करने हेतु आवेदन प्रस्तुत किया गया है।' : 'The applicant has submitted a structured business project proposal seeking bank credit assistance.'}</p>
          <table style={cleanTableStyle}>
            <thead>
              <tr><th style={cleanThStyle}>{isHi ? 'विवरण' : 'Particulars'}</th><th style={cleanThStyle}>{isHi ? 'प्रस्तावित राशि' : 'Proposed Amount'}</th></tr>
            </thead>
            <tbody>
              <tr><td style={cleanTdStyle}>{isHi ? 'कुल परियोजना लागत' : 'Total Project Cost'}</td><td style={cleanTdStyle}>{fmtNum(totalCost)}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'प्रस्तावित बैंक ऋण' : 'Proposed Bank Loan'}</td><td style={cleanTdStyle}>{fmtNum(bankLoan)}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'स्वयं का अंशदान' : 'Own Contribution'}</td><td style={cleanTdStyle}>{fmtNum(ownShare)}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'बैंक वित्त का अनुपात' : 'Bank Finance Ratio'}</td><td style={cleanTdStyle}>{bankPct}%</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'स्वयं के अंशदान का अनुपात' : 'Promoter Contribution Ratio'}</td><td style={cleanTdStyle}>{ownPct}%</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'ऋण का प्रकार' : 'Loan Type'}</td><td style={cleanTdStyle}>{isHi ? 'व्यावसायिक ऋण / व्यवसाय विस्तार' : 'Business Term Loan / Expansion'}</td></tr>
            </tbody>
          </table>
          <p style={{ marginTop: '10px' }}>
            {isHi
              ? `प्रस्तावित परियोजना की लागत के अनुसार बैंक से ${fL(bankLoan)} की वित्तीय सहायता अपेक्षित है तथा ${fL(ownShare)} का अंशदान आवेदक की ओर से प्रस्तावित है।`
              : `Based on the project cost, bank financing of ${fL(bankLoan)} is sought with ${fL(ownShare)} as promoter contribution.`}
          </p>
        </section>

        {/* Section 3 */}
        <section style={secStyle}>
          <h3 style={h3Style}>{isHi ? '3. पारिवारिक एवं व्यावसायिक पृष्ठभूमि' : '3. Family & Business Background'}</h3>
          <div style={{ lineHeight: 1.8 }}>
            <div><strong>{isHi ? 'फर्म का नाम:' : 'Firm Name:'}</strong> {data.firmName || data.customerName || '-'}</div>
            <div><strong>{isHi ? 'व्यवसाय संचालक:' : 'Proprietor / Director:'}</strong> {data.customerName} {data.guardianName ? `(${data.guardianName})` : ''}</div>
            <div><strong>{isHi ? 'व्यवसाय का पता:' : 'Business Address:'}</strong> {data.businessAddress || `${data.applicantDistrict}, ${data.applicantState}`} ({data.premisesType})</div>
            <div><strong>{isHi ? 'व्यवसाय का स्वरूप:' : 'Business Activity:'}</strong> {data.proposedProjectTitle || data.industrySector} {data.alreadyBusinessActivity ? `(${data.alreadyBusinessActivity})` : ''}</div>
            <div><strong>{isHi ? 'स्थान लाभ एवं मार्केट टाई-अप:' : 'Location & Market Tie-ups:'}</strong> {data.locationAdvantage || `${data.applicantDistrict} Commercial Hub`} • {data.marketTieups === 'Yes' ? data.marketTieupDetails : (isHi ? 'प्रत्यक्ष बाजार बिक्री' : 'Direct Market')}</div>
          </div>
        </section>

        {/* Section 4 */}
        <section style={secStyle}>
          <h3 style={h3Style}>{isHi ? '4. वार्षिक आय एवं व्यावसायिक वित्तीय स्थिति' : '4. Annual Income & Business Financial Position'}</h3>
          <table style={cleanTableStyle}>
            <thead>
              <tr><th style={cleanThStyle}>{isHi ? 'वित्तीय विवरण' : 'Financial Particulars'}</th><th style={cleanThStyle}>{isHi ? 'राशि' : 'Amount'}</th></tr>
            </thead>
            <tbody>
              <tr><td style={cleanTdStyle}>{isHi ? 'वार्षिक व्यावसायिक टर्नओवर' : 'Annual Business Turnover'}</td><td style={cleanTdStyle}>{fmtNum(annualTurnover)}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'व्यवसाय से शुद्ध लाभ (वार्षिक)' : 'Annual Business Net Profit'}</td><td style={cleanTdStyle}>{fmtNum(annualBizProfit)}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'स्वयं एवं अन्य मासिक आय' : 'Self & Family Monthly Income'}</td><td style={cleanTdStyle}>{fmtNum(monthlySelf + monthlyFamily)} / {isHi ? 'माह' : 'mo'}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'कुल सकल वार्षिक आय' : 'Total Gross Annual Income'}</td><td style={cleanTdStyle}>{fmtNum(totalGrossAnnual)}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'औसत मासिक शुद्ध घरेलू एवं व्यावसायिक आय' : 'Avg Monthly Net Cashflow'}</td><td style={cleanTdStyle}>{fmtNum(totalMonthlyHouseholdIncome)}</td></tr>
            </tbody>
          </table>
        </section>

        {/* Section 5 */}
        <section style={secStyle}>
          <h3 style={h3Style}>{isHi ? '5. बैलेंस शीट एवं संपत्ति की स्थिति' : '5. Balance Sheet & Asset Position'}</h3>
          <table style={cleanTableStyle}>
            <thead>
              <tr><th style={cleanThStyle}>{isHi ? 'विवरण' : 'Particulars'}</th><th style={cleanThStyle}>{isHi ? 'राशि' : 'Amount'}</th></tr>
            </thead>
            <tbody>
              <tr><td style={cleanTdStyle}>{isHi ? 'मौजूदा कार्यशील निवेश / पूंजी' : 'Existing Working Investment'}</td><td style={cleanTdStyle}>{fmtNum(data.existingInvestment)}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'स्थायी संपत्तियां (भूमि / प्लॉट)' : 'Fixed Assets (Land / Property)'}</td><td style={cleanTdStyle}>{fmtNum(data.landPropertyValue)}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'मशीनरी एवं उपकरण' : 'Machinery & Equipment'}</td><td style={cleanTdStyle}>{fmtNum(data.machineryAssetValue)}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'FD / RD / बीमा / निवेश' : 'FD / RD / Investments'}</td><td style={cleanTdStyle}>{fmtNum(data.fdRdValue)} {data.fdInsuranceDetails ? `(${data.fdInsuranceDetails})` : ''}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'अन्य संपत्तियां' : 'Other Assets'}</td><td style={cleanTdStyle}>{fmtNum(data.otherAssetValue)}</td></tr>
              <tr><td style={cleanTdStyle}>{isHi ? 'कुल देनदारियां' : 'Total Liabilities'}</td><td style={cleanTdStyle}>{fmtNum(data.totalLiabilities)}</td></tr>
              <tr><td style={cleanTdStyle}><strong>{isHi ? 'घोषित कुल नेटवर्थ' : 'Declared Net Worth'}</strong></td><td style={cleanTdStyle}><strong>{fmtNum(netWorthCalc)}</strong></td></tr>
            </tbody>
          </table>
        </section>

        {/* Section 6 */}
        <section style={secStyle}>
          <h3 style={h3Style}>{isHi ? '6. बैंकिंग एवं सिबिल स्थिति' : '6. Banking & CIBIL Profile'}</h3>
          <p>
            {isHi
              ? `आवेदन स्कोर कार्ड के अनुसार आवेदक का सिबिल स्कोर ${data.exactCibilScore || 'N/A'} दर्ज है। ${data.hasExistingLoan === 'No' ? 'आवेदक के नाम पर पूर्व ऋण नहीं होना दर्शाया गया है' : `मौजूदा ऋण स्थिति: ${data.presentLoanDetails || fmtNum(data.pastLoanAmount || data.existingLoanAmount)} (${data.loanRepaymentStatus})`} तथा ${data.bankAccountDetails || data.preferredBank} में खाता होने की जानकारी उपलब्ध है।`
              : `Applicant CIBIL score is ${data.exactCibilScore || 'N/A'} with DPD/Settlement status: ${data.anyDpdSettlement}. Primary banking: ${data.bankAccountDetails || data.preferredBank}.`}
          </p>
          <p style={{ fontWeight: 700, marginBottom: '6px' }}>{isHi ? 'बैंक द्वारा निम्न बिंदुओं की जांच की जानी चाहिए:' : 'Key Verification Points for Bank:'}</p>
          <ol style={{ paddingLeft: '20px', margin: 0 }}>
            <li>{isHi ? 'आवेदक की नवीनतम सिबिल रिपोर्ट।' : 'Latest CIBIL report of applicant & co-applicant.'}</li>
            <li>{isHi ? 'मौजूदा ऋणों एवं ईएमआई की स्थिति।' : 'Existing loan obligations and EMIs.'}</li>
            <li>{isHi ? 'बैंक खाते में नियमित लेन-देन।' : 'Regular banking transactions (12 months statement).'}</li>
            <li>{isHi ? 'व्यवसाय की वास्तविक नकदी प्रवाह स्थिति।' : 'Actual business cashflow & ITR/GST verification.'}</li>
            <li>{isHi ? 'किसी भी खाते का अनियमित अथवा एनपीए न होना।' : 'Confirmation of zero NPA / overdue status.'}</li>
          </ol>
        </section>

        {/* Section 7 & 8 */}
        <section style={secStyle}>
          <h3 style={h3Style}>{isHi ? '7. संपत्ति एवं कोलेटरल सुरक्षा तथा 8. पुनर्भुगतान क्षमता' : '7. Collateral Security & 8. Repayment Capacity'}</h3>
          <p>
            {isHi
              ? `आवेदन में ${data.collateralOffered} (${fmtNum(data.collateralValue)}) एवं कुल ${fmtNum(netWorthCalc)} की नेटवर्थ दर्शाई गई है। व्यवसाय व परिवार से लगभग ${fmtNum(totalMonthlyHouseholdIncome)} प्रति माह की आय उपलब्ध है, जिससे प्रस्तावित ऋण की किस्त का भुगतान संभव प्रतीत होता है।`
              : `Collateral status: ${data.collateralOffered} (${fmtNum(data.collateralValue)}), Net Worth: ${fmtNum(netWorthCalc)}, Monthly Household Cashflow: ${fmtNum(totalMonthlyHouseholdIncome)}.`}
          </p>
        </section>

        {/* Section 9 */}
        <section style={secStyle}>
          <h3 style={h3Style}>{isHi ? '9. ऋण पात्रता के सकारात्मक बिंदु' : '9. Positive Eligibility Highlights'}</h3>
          <ol style={{ paddingLeft: '20px', margin: 0 }}>
            <li>{isHi ? `आवेदक का सिबिल स्कोर ${data.exactCibilScore || 'N/A'} दर्ज है।` : `Applicant CIBIL Score: ${data.exactCibilScore || 'N/A'}.`}</li>
            <li>{isHi ? `आवेदक के पास ${data.pastExperienceYears} का व्यावसायिक अनुभव उपलब्ध है।` : `${data.pastExperienceYears} business experience on record.`}</li>
            <li>{isHi ? `वार्षिक टर्नओवर ${fL(annualTurnover)} एवं शुद्ध लाभ ${fL(annualBizProfit)} प्रदर्शित है।` : `Annual turnover ${fL(annualTurnover)} and net profit ${fL(annualBizProfit)}.`}</li>
            <li>{isHi ? `प्रस्तावित परियोजना में ${fL(ownShare)} (${ownPct}%) स्वयं के अंशदान का प्रावधान है।` : `Promoter contribution of ${fL(ownShare)} (${ownPct}%) provisioned.`}</li>
            <li>{isHi ? `लगभग ${fL(netWorthCalc)} की नेटवर्थ / संपत्ति विवरण उपलब्ध है।` : `Declared net worth of ${fL(netWorthCalc)} on record.`}</li>
            <li>{isHi ? `100-पॉइंट क्रेडिट स्कोरकार्ड में ${data.totalScorecardPoints}/100 (${data.riskBand}) स्कोर प्राप्त हुआ है।` : `100-Point Scorecard rating: ${data.totalScorecardPoints}/100 (${data.riskBand}).`}</li>
          </ol>
        </section>

        {/* Section 10 */}
        <section style={secStyle}>
          <h3 style={h3Style}>{isHi ? '10. अंतिम ऋण पात्रता निष्कर्ष' : '10. Final Eligibility Conclusion'}</h3>
          <p>
            {isHi
              ? `उपलब्ध आवेदन विवरण, वित्तीय दस्तावेजों, आयकर विवरणी एवं व्यावसायिक पृष्ठभूमि के आधार पर ${data.customerName} का ${fL(totalCost)} की परियोजना के विरुद्ध ${fL(bankLoan)} के बैंक ऋण का प्रस्ताव बैंक के विस्तृत मूल्यांकन हेतु प्रस्तुत किए जाने योग्य है।`
              : `Based on available documents and financial profile, ${data.customerName}'s proposal for ${fL(bankLoan)} against ${fL(totalCost)} project cost is viable for detailed bank appraisal.`}
          </p>
          {data.consultantNotes && (
            <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', padding: '10px 14px', borderRadius: '6px', marginTop: '8px', fontSize: '13px' }}>
              <strong>{isHi ? 'फील्ड टिप्पणी:' : 'Consultant Notes:'}</strong> {data.consultantNotes}
            </div>
          )}
        </section>

        {/* ================================================================ */}
        {/* PART 2: BANK BRIEF & LOAN RECOMMENDATION REPORT                  */}
        {/* ================================================================ */}
        <hr style={{ border: 'none', borderTop: '2px solid #6B7280', margin: '32px 0' }} />

        <div style={{ marginBottom: '20px' }}>
          <div style={{ fontWeight: 800, fontSize: '15px', color: '#111827' }}>{isHi ? 'डिजिटल उद्योग सेवा' : 'DIGITAL UDYOG SEVA'}</div>
          <div style={{ fontWeight: 800, fontSize: '16px', color: '#002970', marginTop: '4px' }}>
            {isHi ? 'बैंक ब्रिफ एवं ऋण अनुशंसा रिपोर्ट' : 'BANK BRIEF & LOAN RECOMMENDATION REPORT'}
          </div>
          <div style={{ fontWeight: 700, fontSize: '13.5px', color: '#374151', marginBottom: '14px' }}>
            (BANK BRIEF &amp; LOAN RECOMMENDATION REPORT)
          </div>

          <div style={{ marginBottom: '14px' }}>
            <div><strong>{isHi ? 'प्रति,' : 'To,'}</strong></div>
            <div>{isHi ? 'शाखा प्रबंधक महोदय,' : 'The Branch Manager,'}</div>
            <div>{data.preferredBank || (isHi ? 'संबंधित बैंक शाखा।' : 'Concerned Bank Branch.')}</div>
          </div>

          <p>
            <strong>{isHi ? 'विषय:' : 'Subject:'}</strong>{' '}
            {isHi
              ? `${data.customerName} (${data.firmName || data.customerName}) के ${fL(totalCost)} की प्रस्तावित परियोजना के विरुद्ध ${fL(bankLoan)} के व्यावसायिक ऋण आवेदन पर सकारात्मक विचार करने हेतु बैंक वित्तीय एवं परामर्श रिपोर्ट।`
              : `Financial & Advisory Brief for ${data.customerName} (${data.firmName || data.customerName}) seeking ${fL(bankLoan)} business credit against ${fL(totalCost)} project cost.`}
          </p>

          <p>
            {isHi
              ? `महोदय, ${data.customerName} द्वारा प्रस्तुत व्यावसायिक ऋण आवेदन के संबंध में उपलब्ध दस्तावेजों एवं वित्तीय जानकारी के आधार पर यह बैंक ब्रिफ रिपोर्ट तैयार की गई है। आवेदक द्वारा ${fL(totalCost)} की परियोजना लागत के लिए ${fL(bankLoan)} का बैंक ऋण प्राप्त करने का प्रस्ताव प्रस्तुत किया गया है, जिसमें शेष ${fL(ownShare)} स्वयं के अंशदान के रूप में प्रस्तावित हैं।`
              : `Sir/Madam, based on financial records and declarations submitted by ${data.customerName}, this Bank Brief outlines the business background, repayment capacity (${fmtNum(totalMonthlyHouseholdIncome)}/mo), and net worth (${fmtNum(netWorthCalc)}) for your credit evaluation.`}
          </p>
        </div>

        {/* Sign-off & Disclaimer matching Page 10-11 */}
        <div style={{ borderTop: '1.5px solid #374151', paddingTop: '16px', marginTop: '24px' }}>
          <div style={{ fontWeight: 800, marginBottom: '4px' }}>{isHi ? 'रिपोर्ट तैयारकर्ता' : 'Prepared By'}</div>
          <div style={{ fontWeight: 800, color: '#002970' }}>{isHi ? 'डिजिटल उद्योग सेवा' : 'Digital Udyog Seva'}</div>
          <div style={{ fontSize: '13px', color: '#374151', marginBottom: '10px' }}>
            {isHi ? 'एमएसएमई एवं व्यावसायिक ऋण परामर्शदाता | ऋण पात्रता मूल्यांकन | बैंक परामर्श | परियोजना वित्त' : 'MSME & Business Loan Advisory | Credit Appraisal | Project Finance'}
          </div>
          <div style={{ fontSize: '13px', lineHeight: 1.8 }}>
            <div><strong>{isHi ? 'आवेदक:' : 'Applicant:'}</strong> {data.customerName}</div>
            <div><strong>{isHi ? 'फर्म:' : 'Firm:'}</strong> {data.firmName || '-'}</div>
            <div><strong>{isHi ? 'प्रस्तावित ऋण:' : 'Proposed Loan:'}</strong> {fmtNum(bankLoan)}/-</div>
            <div><strong>{isHi ? 'परियोजना लागत:' : 'Project Cost:'}</strong> {fmtNum(totalCost)}/-</div>
          </div>

          <div style={{ marginTop: '18px', padding: '12px', background: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '12.5px', color: '#475569' }}>
            <strong>{isHi ? 'महत्वपूर्ण सूचना:' : 'Important Notice:'}</strong>{' '}
            {isHi
              ? 'यह रिपोर्ट उपलब्ध दस्तावेजों एवं दी गई जानकारी के आधार पर तैयार की गई प्रारंभिक परामर्श रिपोर्ट है। यह बैंक की ऋण स्वीकृति अथवा ऋण गारंटी नहीं है। अंतिम निर्णय बैंक की स्वतंत्र वित्तीय, कानूनी एवं क्रेडिट जांच पर निर्भर करेगा।'
              : 'This is a preliminary advisory report prepared on the basis of available documents and declared information. It is not a loan sanction or guarantee; final approval rests with the bank.'}
          </div>
        </div>
      </div>

      {/* Print CSS */}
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
            padding: 18px !important;
          }
          .no-print { display: none !important; }
        }
      `}</style>
    </div>
  );
};

const secStyle = { marginBottom: '20px' };
const h3Style = { fontSize: '15px', fontWeight: 800, color: '#111827', margin: '0 0 10px 0' };
const cleanTableStyle = { width: '100%', borderCollapse: 'collapse', marginTop: '6px', fontSize: '13.5px' };
const cleanThStyle = { textAlign: 'left', padding: '6px 10px', borderBottom: '1px solid #9CA3AF', fontWeight: 700, color: '#111827' };
const cleanTdStyle = { padding: '6px 10px', borderBottom: '1px solid #E5E7EB', verticalAlign: 'top' };
