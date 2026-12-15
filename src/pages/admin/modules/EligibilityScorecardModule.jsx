import React, { useState, useEffect } from 'react';
import { useRouter, getApiUrl } from '../../../router/Router';
import { useApp } from '../../../context/AppContext';
import { 
  Calculator, 
  Award, 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  Download, 
  Share2, 
  ArrowRight, 
  TrendingUp, 
  Building2, 
  Users,
  Percent,
  Check,
  X,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  Printer,
  Compass,
  Briefcase,
  Layers,
  ArrowLeft
} from 'lucide-react';
import { BankPresentationModal } from '../components/BankPresentationModal';

export const EligibilityScorecardModule = () => {
  const { currentPath, navigate } = useRouter();
  const { showToast } = useApp();

  const isScorecardOnly = currentPath === '/admin/scorecards';
  const [assessmentStep, setAssessmentStep] = useState(0);

  // Saved Score Cards History (MySQL)
  const [savedScorecards, setSavedScorecards] = useState([]);
  const [activeScorecardCode, setActiveScorecardCode] = useState('');
  const [savingScorecard, setSavingScorecard] = useState(false);

  // Extra Printed Score Card fields
  const [whatsappNo, setWhatsappNo] = useState('');
  const [alreadyBusinessActivity, setAlreadyBusinessActivity] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [pastSubsidyAvailed, setPastSubsidyAvailed] = useState('No');
  const [pastLoanAmount, setPastLoanAmount] = useState(0);
  const [presentLoanDetails, setPresentLoanDetails] = useState('');

  // -------------------------------------------------------------
  // COMPREHENSIVE 8-STAGE PARAMETERS STATE
  // -------------------------------------------------------------
  // Stage 1: Applicant Selection & Basic Info
  const [customerList, setCustomerList] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerCode, setCustomerCode] = useState('');
  const [applicantMobile, setApplicantMobile] = useState('');
  const [applicantState, setApplicantState] = useState('Rajasthan');
  const [applicantDistrict, setApplicantDistrict] = useState('');
  const [targetScheme, setTargetScheme] = useState('All Schemes (Multi-Scheme Assessment)');

  // Load real customers & preselected customer from Customer 360
  useEffect(() => {
    try {
      const pre = localStorage.getItem('dus_eligibility_preselect');
      if (pre) {
        const parsed = JSON.parse(pre);
        if (parsed.name) setCustomerName(parsed.name);
        if (parsed.firm) setFirmName(parsed.firm);
        if (parsed.code) setCustomerCode(parsed.code);
        if (parsed.mobile) setApplicantMobile(parsed.mobile);
        if (parsed.email) setApplicantEmail(parsed.email);
        if (parsed.state) setApplicantState(parsed.state);
        if (parsed.city) setApplicantDistrict(parsed.city);
        if (parsed.scheme) setTargetScheme(parsed.scheme);
        if (Number(parsed.loan_amount || 0) > 0) {
          setMachineryCost(Number(parsed.loan_amount));
          setBuildingCost(0);
          setWorkingCapital(0);
        }
        localStorage.removeItem('dus_eligibility_preselect');
      }
    } catch (e) {}

    fetch(getApiUrl('api/v1/customers.php?action=list'))
      .then(r => r.json())
      .then(d => {
        const rows = Array.isArray(d.data) ? d.data : (Array.isArray(d.customers) ? d.customers : []);
        if ((d.status || d.success) && rows.length > 0) {
          setCustomerList(rows.slice(0, 100));
        } else {
          setCustomerList([]);
        }
      })
      .catch(() => setCustomerList([]));

    loadSavedScorecards();
  }, []);

  const loadSavedScorecards = () => {
    fetch(getApiUrl('api/v1/scorecards.php?action=list'))
      .then(r => r.json())
      .then(d => {
        if (d.status && Array.isArray(d.data)) {
          setSavedScorecards(d.data);
        }
      })
      .catch(() => {});
  };

  const handleNewBlankScorecard = () => {
    setActiveScorecardCode('');
    setCustomerName('');
    setFirmName('');
    setApplicantMobile('');
    setWhatsappNo('');
    setApplicantEmail('');
    setApplicantAge(30);
    setApplicantGender('Male');
    setSocialCategory('General');
    setExactCibilScore('');
    setAnyDpdSettlement('No');
    setAlreadyBusinessActivity('');
    setExistingInvestment(0);
    setIndustrySector('');
    setBusinessAddress('');
    setPremisesType('Own');
    setPastSubsidyAvailed('No');
    setBankAccountDetails('');
    setHasExistingLoan('No');
    setPastLoanAmount(0);
    setLoanRepaymentStatus('Regular');
    setPresentLoanDetails('');
    setMachineryCost(0);
    setBuildingCost(0);
    setWorkingCapital(0);
    setItrYearsFiled('No');
    setLatestTurnover(0);
    setCollateralOffered('No');
    setCollateralValue(0);
    setFdInsuranceDetails('');
    setLandPropertyValue(0);
    setMachineryAssetValue(0);
    setOtherAssetValue(0);
    setTotalLiabilities(0);
    setNetWorthValue(0);
    setLocationAdvantage('');
    setMarketTieups('No');
    setMarketTieupDetails('');
    setMonthlySelfIncome(0);
    setBusinessAnnualIncome(0);
    setFamilyOtherIncome(0);
    setDependentsCount(0);
    setEducationLevel('');
    setPastExperienceYears('');
    setConsultantNotes('');
    setAssessmentStep(0);
    showToast('Blank Score Card ready for new client entry.', 'info');
  };

  const handleLoadScorecard = (sc) => {
    if (!sc || !sc.payload) return;
    const p = sc.payload;
    setActiveScorecardCode(sc.scorecard_code || '');
    setCustomerName(p.customerName ?? sc.applicant_name ?? '');
    setFirmName(p.firmName ?? sc.firm_name ?? '');
    setApplicantMobile(p.applicantMobile ?? sc.mobile ?? '');
    setWhatsappNo(p.whatsappNo ?? '');
    setApplicantEmail(p.applicantEmail ?? sc.email ?? '');
    setApplicantAge(p.applicantAge ?? 30);
    setApplicantGender(p.applicantGender ?? 'Male');
    setSocialCategory(p.socialCategory ?? 'General');
    setExactCibilScore(p.exactCibilScore ?? sc.cibil_score ?? '');
    setAnyDpdSettlement(p.anyDpdSettlement ?? 'No');
    setAlreadyBusinessActivity(p.alreadyBusinessActivity ?? '');
    setExistingInvestment(p.existingInvestment ?? 0);
    setIndustrySector(p.industrySector ?? '');
    setBusinessAddress(p.businessAddress ?? '');
    setPremisesType(p.premisesType ?? 'Own');
    setPastSubsidyAvailed(p.pastSubsidyAvailed ?? 'No');
    setBankAccountDetails(p.bankAccountDetails ?? '');
    setHasExistingLoan(p.hasExistingLoan ?? 'No');
    setPastLoanAmount(p.pastLoanAmount ?? 0);
    setLoanRepaymentStatus(p.loanRepaymentStatus ?? 'Regular');
    setPresentLoanDetails(p.presentLoanDetails ?? '');
    setMachineryCost(p.machineryCost ?? 0);
    setBuildingCost(p.buildingCost ?? 0);
    setWorkingCapital(p.workingCapital ?? 0);
    setItrYearsFiled(p.itrYearsFiled ?? 'No');
    setLatestTurnover(p.latestTurnover ?? 0);
    setCollateralOffered(p.collateralOffered ?? 'No');
    setCollateralValue(p.collateralValue ?? 0);
    setFdInsuranceDetails(p.fdInsuranceDetails ?? '');
    setLandPropertyValue(p.landPropertyValue ?? 0);
    setMachineryAssetValue(p.machineryAssetValue ?? 0);
    setOtherAssetValue(p.otherAssetValue ?? 0);
    setTotalLiabilities(p.totalLiabilities ?? 0);
    setNetWorthValue(p.netWorthValue ?? 0);
    setLocationAdvantage(p.locationAdvantage ?? '');
    setMarketTieups(p.marketTieups ?? 'No');
    setMarketTieupDetails(p.marketTieupDetails ?? '');
    setMonthlySelfIncome(p.monthlySelfIncome ?? 0);
    setBusinessAnnualIncome(p.businessAnnualIncome ?? 0);
    setFamilyOtherIncome(p.familyOtherIncome ?? 0);
    setDependentsCount(p.dependentsCount ?? 0);
    setEducationLevel(p.educationLevel ?? '');
    setPastExperienceYears(p.pastExperienceYears ?? '');
    setConsultantNotes(p.consultantNotes ?? '');
    if (p.targetScheme) setTargetScheme(p.targetScheme);
    showToast(`Loaded Score Card ${sc.scorecard_code} (${sc.applicant_name})`, 'success');
  };

  const handleSaveScorecardToDb = async () => {
    if (!customerName.trim()) {
      showToast('Please enter Applicant Name first.', 'error');
      return;
    }
    setSavingScorecard(true);
    try {
      const payload = {
        customerName, firmName, applicantMobile, whatsappNo, applicantEmail, applicantAge, applicantGender, socialCategory,
        applicantState, applicantDistrict, exactCibilScore, anyDpdSettlement, alreadyBusinessActivity, existingInvestment,
        industrySector, businessAddress, premisesType, pastSubsidyAvailed, bankAccountDetails, hasExistingLoan,
        pastLoanAmount, existingLoanAmount, loanRepaymentStatus, presentLoanDetails, machineryCost, buildingCost,
        workingCapital, totalProjectCost, pmegpSubsidyAmount, pmegpSubsidyPercent, dscr: dscrRatio, itrYearsFiled,
        latestTurnover, collateralOffered, collateralValue, fdInsuranceDetails, landPropertyValue, machineryAssetValue,
        otherAssetValue, totalLiabilities, netWorthValue, locationAdvantage, marketTieups, marketTieupDetails,
        monthlySelfIncome, businessAnnualIncome, familyOtherIncome, dependentsCount, educationLevel, pastExperienceYears,
        consultantNotes, targetScheme
      };
      const res = await fetch(getApiUrl('api/v1/scorecards.php?action=save'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scorecard_code: activeScorecardCode,
          applicant_name: customerName.trim(),
          mobile: applicantMobile,
          email: applicantEmail,
          firm_name: firmName,
          project_cost: totalProjectCost,
          target_scheme: targetScheme,
          cibil_score: exactCibilScore,
          total_score: totalScorecardPoints,
          risk_band: riskBand,
          payload
        })
      });
      const data = await res.json();
      if (res.ok && data.status) {
        setActiveScorecardCode(data.scorecard_code);
        loadSavedScorecards();
        showToast(`Score Card ${data.scorecard_code} saved permanently to MySQL!`, 'success');
      } else {
        showToast(data.message || 'Failed to save Score Card.', 'error');
      }
    } catch {
      showToast('Network error saving Score Card.', 'error');
    } finally {
      setSavingScorecard(false);
    }
  };

  const handleCustomerSelect = (selectedName) => {
    setCustomerName(selectedName);
    const found = customerList.find(c => (c.company_name || c.name) === selectedName || c.name === selectedName);
    if (found) {
      setCustomerCode(found.customer_code || `CUST-${found.id}`);
      if (found.mobile) setApplicantMobile(found.mobile);
      if (found.state) setApplicantState(found.state);
      if (found.district || found.city) setApplicantDistrict(found.district || found.city);
    }
  };

  // Stage 2: Social, Demographic & Family Profile (Mandatory for PMEGP / Stand-Up India)
  const [applicantAge, setApplicantAge] = useState(34);
  const [applicantGender, setApplicantGender] = useState('Male'); // Male, Female, Transgender
  const [socialCategory, setSocialCategory] = useState('Special'); // General, Special (SC, ST, OBC, Minority, Women, Ex-Servicemen, Divyang, Hill Area)
  const [educationLevel, setEducationLevel] = useState('Graduate / Degree Holder');
  const [familyMembersCount, setFamilyMembersCount] = useState(4);
  const [familyCibilStatus, setFamilyCibilStatus] = useState('All Co-Applicants 730+ (Clean)');

  // Stage 3: Enterprise & Industry Profile
  const [constitution, setConstitution] = useState('Private Limited'); // Proprietorship, Partnership, Private Limited, LLP, SHG
  const [activityType, setActivityType] = useState('Manufacturing'); // Manufacturing / Processing, Service Sector, Trading
  const [industrySector, setIndustrySector] = useState('Agro & Food Processing');
  const [locationType, setLocationType] = useState('Rural'); // Rural Area (25%-35% subsidy), Urban Area (15%-25% subsidy)

  // Stage 4: Project Cost & Financial Estimates
  const [machineryCost, setMachineryCost] = useState(1800000);
  const [buildingCost, setBuildingCost] = useState(400000);
  const [workingCapital, setWorkingCapital] = useState(300000);
  const [expectedAnnualTurnover, setExpectedAnnualTurnover] = useState(4500000);
  const [expectedNetProfitMargin, setExpectedNetProfitMargin] = useState(16); // %
  const [dscrRatio, setDscrRatio] = useState(2.14);

  // Stage 5: Credit & Banking Viability
  const [cibilScoreBand, setCibilScoreBand] = useState('750+ (Prime Grade)'); // 750+, 700-749, 650-699, <650
  const [hasExistingLoan, setHasExistingLoan] = useState('No');
  const [existingLoanAmount, setExistingLoanAmount] = useState(0);
  const [preferredBank, setPreferredBank] = useState('Bank of Baroda');
  const [collateralOffered, setCollateralOffered] = useState('Collateral-Free via CGTMSE Guarantee');

  // Stage 6: Document Readiness Checklist & Additional Custom Docs
  const [docReadiness, setDocReadiness] = useState({
    aadhaarPan: true,
    udyamRegistration: true,
    detailedProjectReport: true,
    machineryQuotations: true,
    bankStatements: true,
    itrFinancials: true,
    landRecordsLease: true
  });
  const [extraDocs, setExtraDocs] = useState([
    { name: 'FSSAI Food License / Pollution NOC', checked: true },
    { name: 'CA Net Worth Certificate', checked: true }
  ]);
  const [newExtraDoc, setNewExtraDoc] = useState('');

  // Auto-Priced Eligibility Fee + Document Preparation Add-ons + Invoice/PhonePe Link
  const [docAddons, setDocAddons] = useState([
    { id: 'dpr', name: 'Detailed Project Report (DPR)', rate: 5000, selected: false },
    { id: 'cma', name: '5-Year CMA Financial Data', rate: 3500, selected: false },
    { id: 'udyam', name: 'Udyam MSME Registration', rate: 999, selected: false },
    { id: 'gst', name: 'GST Registration & Filing', rate: 1499, selected: false },
    { id: 'networth', name: 'CA Net Worth Certificate', rate: 2500, selected: false },
    { id: 'fssai', name: 'FSSAI Food License', rate: 2999, selected: false }
  ]);
  const [generatedInvoice, setGeneratedInvoice] = useState(null);
  const [generatingLink, setGeneratingLink] = useState(false);

  // Bank Presentation & Score Card Physical Form Intake State
  const [showBankPresentation, setShowBankPresentation] = useState(false);
  const [firmName, setFirmName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [exactCibilScore, setExactCibilScore] = useState('748');
  const [anyDpdSettlement, setAnyDpdSettlement] = useState('No');
  const [premisesType, setPremisesType] = useState('Own');
  const [existingInvestment, setExistingInvestment] = useState(1500000);
  const [projectNature, setProjectNature] = useState('Existing Expansion');
  const [proposedProjectTitle, setProposedProjectTitle] = useState('Agro Processing & Machinery Expansion Unit');
  const [bankAccountDetails, setBankAccountDetails] = useState('SBI Current A/c & HDFC Saving');
  const [loanRepaymentStatus, setLoanRepaymentStatus] = useState('Regular');
  const [currentMonthlyEmi, setCurrentMonthlyEmi] = useState(0);
  const [itrYearsFiled, setItrYearsFiled] = useState('3 Years');
  const [gstFiledStatus, setGstFiledStatus] = useState('Yes (Regular)');
  const [latestTurnover, setLatestTurnover] = useState(4500000);
  const [collateralValue, setCollateralValue] = useState(3500000);
  const [collateralDetails, setCollateralDetails] = useState('Residential / Commercial Plot');
  const [fdRdValue, setFdRdValue] = useState(500000);
  const [fdInsuranceDetails, setFdInsuranceDetails] = useState('SBI FD / LIC Policy');
  const [landPropertyValue, setLandPropertyValue] = useState(3500000);
  const [machineryAssetValue, setMachineryAssetValue] = useState(800000);
  const [otherAssetValue, setOtherAssetValue] = useState(250000);
  const [totalLiabilities, setTotalLiabilities] = useState(0);
  const [netWorthValue, setNetWorthValue] = useState(5050000);
  const [locationAdvantage, setLocationAdvantage] = useState('Prime Highway / Industrial Hub with strong local B2B & mandi connectivity');
  const [marketTieups, setMarketTieups] = useState('Yes');
  const [marketTieupDetails, setMarketTieupDetails] = useState('Existing wholesale supply contracts with regional distributors');
  const [monthlySelfIncome, setMonthlySelfIncome] = useState(50000);
  const [businessAnnualIncome, setBusinessAnnualIncome] = useState(800000);
  const [familyOtherIncome, setFamilyOtherIncome] = useState(30000);
  const [familyIncomeSource, setFamilyIncomeSource] = useState('Family / Rental / Agriculture');
  const [dependentsCount, setDependentsCount] = useState(3);
  const [pastExperienceYears, setPastExperienceYears] = useState('10 Years Business Experience');
  const [consultantNotes, setConsultantNotes] = useState('');

  // Calculations
  const totalProjectCost = Number(machineryCost || 0) + Number(buildingCost || 0) + Number(workingCapital || 0);
  const eligibilityFee = totalProjectCost < 1000000 ? 2100 : 5100;
  const docsFeeTotal = docAddons.filter(d => d.selected).reduce((sum, d) => sum + d.rate, 0);
  const totalInvoiceAmount = eligibilityFee + docsFeeTotal;

  const handleGenerateInvoiceAndLink = async () => {
    const clientLabel = (firmName || customerName || '').trim();
    if (!clientLabel) {
      showToast('Please enter Applicant or Firm Name before generating an invoice.', 'error');
      return;
    }
    setGeneratingLink(true);
    let invId = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`;
    const selectedDocs = docAddons.filter(d => d.selected);
    const serviceDesc = `Eligibility Assessment (${clientLabel})${selectedDocs.length ? ` + ${selectedDocs.length} Docs` : ''}`;

    try {
      const matchedCust = customerList.find(c => (c.company_name || c.name) === clientLabel || c.name === customerName);
      const invRes = await fetch(getApiUrl('api/v1/invoices.php?action=create'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: matchedCust?.id || null,
          customer_name: clientLabel,
          customer_email: applicantEmail || matchedCust?.email || '',
          service_name: serviceDesc,
          subtotal: totalInvoiceAmount,
          payment_mode: 'PhonePe / UPI'
        })
      });
      const invData = await invRes.json();
      if (invRes.ok && invData.status && invData.data?.invoice_no) {
        invId = invData.data.invoice_no;
      }
    } catch (e) {}

    const fallbackUrl = `${window.location.origin}/user/dashboard?pay_invoice=${invId}&amount=${totalInvoiceAmount}`;
    let phonepeLink = fallbackUrl;
    let isLivePhonepe = false;

    try {
      const res = await fetch(getApiUrl('api/v1/phonepe.php?action=create_payment'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: totalInvoiceAmount,
          description: `${invId} - ${serviceDesc}`,
          redirect_url: `${window.location.origin}/user/dashboard?paid_invoice=${invId}`
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.redirect_url) {
        phonepeLink = data.redirect_url;
        isLivePhonepe = true;
      }
    } catch (e) {}

    setGeneratedInvoice({
      id: invId,
      customerName: clientLabel,
      customerCode,
      eligibilityFee,
      selectedDocs,
      totalAmount: totalInvoiceAmount,
      paymentUrl: phonepeLink,
      isLivePhonepe
    });
    setGeneratingLink(false);
    showToast(`Invoice ${invId} (₹${totalInvoiceAmount.toLocaleString('en-IN')}) saved & Payment Link generated!`, 'success');
  };

  // PMEGP Subsidy Logic
  // General Category: 15% Urban, 25% Rural. Special Category (Women/SC/ST/OBC/Minority/Divyang/NER): 25% Urban, 35% Rural.
  const isSpecialBeneficiary = socialCategory === 'Special' || applicantGender === 'Female';
  let pmegpSubsidyPercent = 15;
  let promoterContributionPercent = 10;

  if (isSpecialBeneficiary) {
    pmegpSubsidyPercent = locationType === 'Rural' ? 35 : 25;
    promoterContributionPercent = 5;
  } else {
    pmegpSubsidyPercent = locationType === 'Rural' ? 25 : 15;
    promoterContributionPercent = 10;
  }

  const promoterContributionAmount = (totalProjectCost * promoterContributionPercent) / 100;
  const pmegpSubsidyAmount = Math.min(
    (totalProjectCost * pmegpSubsidyPercent) / 100,
    activityType === 'Manufacturing' ? 1750000 : 700000
  );
  const bankTermLoanAmount = totalProjectCost - promoterContributionAmount;

  // 100-Point Scorecard Underwriting Algorithm
  const applicantScore = (applicantAge >= 21 && applicantAge <= 55 ? 5 : 3) + (educationLevel.includes('Graduate') ? 5 : 4) + (applicantGender === 'Female' || socialCategory === 'Special' ? 5 : 4); // max 15
  const businessScore = (activityType === 'Manufacturing' ? 10 : 8) + (locationType === 'Rural' ? 5 : 4) + (industrySector.includes('Agro') ? 5 : 4); // max 20
  const financialScore = (totalProjectCost >= 1000000 && totalProjectCost <= 5000000 ? 10 : 8) + (expectedNetProfitMargin >= 15 ? 5 : 3) + (dscrRatio >= 2.0 ? 5 : 3); // max 20
  const creditScore = cibilScoreBand.startsWith('750') ? 20 : cibilScoreBand.startsWith('700') ? 16 : 10; // max 20
  const promoterScore = promoterContributionPercent <= 10 ? 10 : 8; // max 10
  const docScore = Object.values(docReadiness).filter(Boolean).length * 2.14; // max 15

  const totalScorecardPoints = Math.min(100, Math.round(applicantScore + businessScore + financialScore + creditScore + promoterScore + docScore));

  const riskBand = totalScorecardPoints >= 85 ? 'Grade A+ — Prime Eligibility (Instant Approval Track)' :
                   totalScorecardPoints >= 70 ? 'Grade A — Low Risk (High Likelihood of Bank Sanction)' :
                   totalScorecardPoints >= 55 ? 'Grade B — Moderate Risk (Conditional Approval)' :
                   'Grade C — High Risk (Additional Collateral or Guarantor Required)';

  const riskBadgeColor = totalScorecardPoints >= 85 ? '#16A34A' : totalScorecardPoints >= 70 ? '#008BCB' : totalScorecardPoints >= 55 ? '#F59E0B' : '#DC2626';

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: '800', color: '#002970', margin: '0 0 4px 0' }}>
            Government Scheme Eligibility &amp; Underwriting Engine
          </h1>
          <p style={{ fontSize: '0.9rem', color: '#64748B', margin: 0 }}>
            Multi-scheme margin money subsidy calculation, bank viability underwriting and 100-point risk scorecard
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            type="button"
            onClick={() => setAssessmentStep(assessmentStep === 8 ? 1 : 8)}
            style={{
              padding: '10px 18px',
              background: '#FFFFFF',
              color: '#002970',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              fontWeight: '700',
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Award size={16} color="#00BAF2" />
            <span>{assessmentStep === 8 ? 'Back to Parameters' : 'View 100-Point Scorecard'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBankPresentation(true)}
            style={{
              padding: '10px 18px',
              background: '#002970',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '700',
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 12px rgba(0,41,112,0.2)'
            }}
          >
            <FileText size={16} />
            <span>Bank Presentation Brief (11-Chapter PDF)</span>
          </button>

          <a
            href={activeScorecardCode ? getApiUrl(`api/v1/generate_pdf.php?type=scorecard&id=${encodeURIComponent(activeScorecardCode)}&mode=download`) : '#'}
            onClick={(e) => {
              if (!activeScorecardCode) {
                e.preventDefault();
                showToast('Please click "Save Score Card to DB" first to download the official PDF.', 'warning');
              }
            }}
            download={activeScorecardCode ? `Scorecard_${activeScorecardCode}.pdf` : undefined}
            style={{
              padding: '10px 20px',
              background: '#00BAF2',
              color: '#FFFFFF',
              borderRadius: '8px',
              fontWeight: '700',
              fontSize: '0.88rem',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 12px rgba(0,186,242,0.25)'
            }}
          >
            <Download size={16} />
            <span>Download Official Report PDF</span>
          </a>
        </div>
      </div>

      {/* Saved Score Cards Bar & New Blank Sheet Button */}
      <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px 16px', marginBottom: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '0.84rem', color: '#002970' }}>Saved Score Cards ({savedScorecards.length}):</strong>
          <select
            value={activeScorecardCode}
            onChange={e => {
              const found = savedScorecards.find(s => s.scorecard_code === e.target.value);
              if (found) handleLoadScorecard(found);
            }}
            style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', minWidth: '240px' }}
          >
            <option value="">-- Load Saved Client Score Card --</option>
            {savedScorecards.map(sc => (
              <option key={sc.scorecard_code} value={sc.scorecard_code}>
                {sc.scorecard_code} — {sc.applicant_name} ({sc.total_score}/100)
              </option>
            ))}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" onClick={handleNewBlankScorecard} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#F8FAFC', color: '#002970', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>
            + New Blank Score Card
          </button>
          <button type="button" disabled={savingScorecard} onClick={handleSaveScorecardToDb} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#16A34A', color: '#FFFFFF', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>
            {savingScorecard ? 'Saving...' : 'Save Score Card to DB'}
          </button>
        </div>
      </div>

      {/* Top 4 KPI Banner */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '16px',
        marginBottom: '24px'
      }}>
        <div style={{ background: '#FFFFFF', borderRadius: '12px', padding: '18px 20px', border: '1px solid #E2E8F0' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: '600', color: '#64748B' }}>Total Project Outlay</div>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>
            ₹{(totalProjectCost / 100000).toFixed(2)} Lakhs
          </div>
          <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '2px' }}>Machinery + Shed + WC</div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '12px', padding: '18px 20px', border: '1px solid #E2E8F0' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: '600', color: '#64748B' }}>Proposed Bank Loan</div>
          <div style={{ fontSize: '1.65rem', fontWeight: '800', color: '#16A34A', marginTop: '4px' }}>
            ₹{(bankTermLoanAmount / 100000).toFixed(2)} Lakhs
          </div>
          <div style={{ fontSize: '0.76rem', color: '#16A34A', marginTop: '2px', fontWeight: '700' }}>
            Bank Credit Requirement
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '12px', padding: '18px 20px', border: '1px solid #E2E8F0' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: '600', color: '#64748B' }}>Promoter Margin Money</div>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>
            {promoterContributionPercent}% (₹{(promoterContributionAmount / 100000).toFixed(2)}L)
          </div>
          <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '2px' }}>Borrower Equity Required</div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '12px', padding: '18px 20px', border: '1px solid #E2E8F0' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: '600', color: '#64748B' }}>Viability Underwriting Score</div>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: riskBadgeColor, marginTop: '4px' }}>
            {totalScorecardPoints} / 100
          </div>
          <div style={{ fontSize: '0.76rem', color: riskBadgeColor, marginTop: '2px', fontWeight: '700' }}>
            Grade A+ Prime Eligibility
          </div>
        </div>
      </div>

      {/* Main Assessment Layout: Split Screen (Parameters + Multi-Scheme Comparison & Scorecard) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 0.9fr)', gap: '20px', alignItems: 'start', width: '100%' }}>
        
        {/* Left Column: Interactive Parameters Workspace */}
        <div style={{ background: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '24px', boxShadow: '0 4px 14px rgba(0,0,0,0.02)', minWidth: 0, overflow: 'hidden' }}>
          
          {/* Stage Tab Buttons */}
          <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #E2E8F0', paddingBottom: '14px', marginBottom: '20px', overflowX: 'auto' }}>
            {[
              { num: 0, label: 'Office Score Card (1-Page)' },
              { num: 1, label: 'Applicant' },
              { num: 2, label: 'Social & Area' },
              { num: 3, label: 'Enterprise' },
              { num: 4, label: 'Financials' },
              { num: 5, label: 'Documents' },
              { num: 6, label: 'Bank Profile & Assets' }
            ].map(st => {
              const active = assessmentStep === st.num;
              return (
                <button
                  key={st.num}
                  type="button"
                  onClick={() => setAssessmentStep(st.num)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    background: active ? '#00BAF2' : '#F1F5F9',
                    color: active ? '#FFFFFF' : '#475569',
                    fontWeight: active ? '700' : '600',
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {st.num === 0 ? st.label : `Step ${st.num}: ${st.label}`}
                </button>
              );
            })}
          </div>

          {/* TAB 0: DIGITAL UDYOG SEVA - 1-PAGE OFFICE SCORE CARD */}
          {assessmentStep === 0 && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '2px solid #002970', paddingBottom: '10px' }}>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '900', color: '#002970', margin: 0 }}>
                    DIGITAL UDYOG SEVA — SCORE CARD
                  </h3>
                  <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                    Complete 1-Page Client Intake &amp; Eligibility Sheet (Saves to MySQL + Generates 11-Chapter Bank Brief)
                  </span>
                </div>
                <select value={targetScheme} onChange={e => setTargetScheme(e.target.value)} style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #00BAF2', fontSize: '0.8rem', fontWeight: '700', color: '#002970' }}>
                  <option value="Bank Term Loan / CC Limit (Standard Bank SOP)">Bank Term Loan / CC Limit (Bank SOP)</option>
                  <option value="PMEGP (15%-35% Margin Money)">PMEGP (15%-35% Subsidy)</option>
                  <option value="MUDRA (Shishu / Kishor / Tarun)">MUDRA Yojana</option>
                  <option value="CGTMSE (Collateral-Free Term Loan)">CGTMSE Credit Guarantee</option>
                  <option value="PMFME (Food & Agro Processing - 35%)">PMFME (35% Subsidy)</option>
                  <option value="State Industrial Subsidy (RIPS)">State MSME Subsidy (RIPS)</option>
                  <option value="Stand-Up India (SC/ST/Women)">Stand-Up India</option>
                </select>
              </div>

              {/* 1. Application Details */}
              <div style={{ marginBottom: '16px', background: '#F8FAFC', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#002970', marginBottom: '8px', textDecoration: 'underline' }}>1. Application Details</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  <div><label className="paytm-form-label">Name *</label><input className="paytm-form-control" value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="Applicant Full Name" /></div>
                  <div><label className="paytm-form-label">Gender</label><select className="paytm-form-control" value={applicantGender} onChange={e => setApplicantGender(e.target.value)}><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option></select></div>
                  <div><label className="paytm-form-label">Age</label><input type="number" className="paytm-form-control" value={applicantAge} onChange={e => setApplicantAge(e.target.value)} /></div>
                  <div><label className="paytm-form-label">Category</label><select className="paytm-form-control" value={socialCategory} onChange={e => setSocialCategory(e.target.value)}><option value="General">General</option><option value="OBC">OBC</option><option value="SC">SC</option><option value="ST">ST</option><option value="Special">Special (Women/Minority)</option></select></div>
                  <div><label className="paytm-form-label">Mobile No.</label><input className="paytm-form-control" value={applicantMobile} onChange={e => setApplicantMobile(e.target.value)} placeholder="10-digit mobile" /></div>
                  <div><label className="paytm-form-label">WhatsApp No.</label><input className="paytm-form-control" value={whatsappNo} onChange={e => setWhatsappNo(e.target.value)} placeholder="WhatsApp number" /></div>
                  <div><label className="paytm-form-label">Email ID</label><input type="email" className="paytm-form-control" value={applicantEmail} onChange={e => setApplicantEmail(e.target.value)} placeholder="client@gmail.com" /></div>
                  <div><label className="paytm-form-label">CIBIL Score</label><input className="paytm-form-control" value={exactCibilScore} onChange={e => setExactCibilScore(e.target.value)} placeholder="e.g. 748" /></div>
                  <div><label className="paytm-form-label">Any DPD / Settlement?</label><select className="paytm-form-control" value={anyDpdSettlement} onChange={e => setAnyDpdSettlement(e.target.value)}><option value="No">No</option><option value="Yes">Yes</option></select></div>
                </div>
              </div>

              {/* 2. Business Information */}
              <div style={{ marginBottom: '16px', background: '#F8FAFC', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#002970', marginBottom: '8px', textDecoration: 'underline' }}>2. Business Information</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div><label className="paytm-form-label">Already Business Activity</label><input className="paytm-form-control" value={alreadyBusinessActivity} onChange={e => setAlreadyBusinessActivity(e.target.value)} placeholder="e.g. Dairy Farm / Tractor Dealership" /></div>
                  <div><label className="paytm-form-label">Investment Already Working (Rs.)</label><input type="number" className="paytm-form-control" value={existingInvestment} onChange={e => setExistingInvestment(e.target.value)} /></div>
                  <div><label className="paytm-form-label">Proposed Business Activity</label><input className="paytm-form-control" value={industrySector} onChange={e => setIndustrySector(e.target.value)} placeholder="New / Expansion Activity" /></div>
                  <div><label className="paytm-form-label">Firm Name</label><input className="paytm-form-control" value={firmName} onChange={e => setFirmName(e.target.value)} placeholder="Enterprise / Firm Name" /></div>
                  <div><label className="paytm-form-label">Business Address</label><input className="paytm-form-control" value={businessAddress} onChange={e => setBusinessAddress(e.target.value)} placeholder="Full address with pincode" /></div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div><label className="paytm-form-label">Premises</label><select className="paytm-form-control" value={premisesType} onChange={e => setPremisesType(e.target.value)}><option value="Own">Own</option><option value="Rental">Rental</option></select></div>
                    <div><label className="paytm-form-label">Past Subsidy (5 Yr)?</label><select className="paytm-form-control" value={pastSubsidyAvailed} onChange={e => setPastSubsidyAvailed(e.target.value)}><option value="No">No</option><option value="Yes">Yes</option></select></div>
                  </div>
                </div>
              </div>

              {/* 3. Banking & Loan Details */}
              <div style={{ marginBottom: '16px', background: '#F8FAFC', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#002970', marginBottom: '8px', textDecoration: 'underline' }}>3. Banking &amp; Loan Details</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  <div><label className="paytm-form-label">Bank Account Details</label><input className="paytm-form-control" value={bankAccountDetails} onChange={e => setBankAccountDetails(e.target.value)} placeholder="e.g. HDFC Saving / SBI Current" /></div>
                  <div><label className="paytm-form-label">Any Past Loan?</label><select className="paytm-form-control" value={hasExistingLoan} onChange={e => setHasExistingLoan(e.target.value)}><option value="No">No</option><option value="Yes">Yes</option></select></div>
                  <div><label className="paytm-form-label">Past Loan Amount (Rs.) &amp; Status</label><div style={{ display: 'flex', gap: '6px' }}><input type="number" className="paytm-form-control" value={pastLoanAmount} onChange={e => setPastLoanAmount(e.target.value)} /><select className="paytm-form-control" value={loanRepaymentStatus} onChange={e => setLoanRepaymentStatus(e.target.value)}><option value="Regular">Regular</option><option value="OD">OD</option><option value="NPA">NPA</option></select></div></div>
                  <div><label className="paytm-form-label">Present Loan Details / EMI</label><input className="paytm-form-control" value={presentLoanDetails} onChange={e => setPresentLoanDetails(e.target.value)} placeholder="e.g. 7 Lac / 8K interest" /></div>
                  <div><label className="paytm-form-label">Project Cost (Rs.)</label><input type="number" className="paytm-form-control" value={machineryCost} onChange={e => setMachineryCost(Number(e.target.value))} placeholder="Total Project Cost" /></div>
                  <div><label className="paytm-form-label">ITR Filed (Years) &amp; Latest Turnover</label><div style={{ display: 'flex', gap: '6px' }}><input className="paytm-form-control" value={itrYearsFiled} onChange={e => setItrYearsFiled(e.target.value)} placeholder="e.g. 3 Yrs / No" /><input type="number" className="paytm-form-control" value={latestTurnover} onChange={e => setLatestTurnover(e.target.value)} placeholder="Turnover ₹" /></div></div>
                </div>
              </div>

              {/* 4. Collateral & Assets */}
              <div style={{ marginBottom: '16px', background: '#F8FAFC', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#002970', marginBottom: '8px', textDecoration: 'underline' }}>4. Collateral &amp; Assets (with Proof)</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                  <div><label className="paytm-form-label">Collateral Security?</label><select className="paytm-form-control" value={collateralOffered} onChange={e => setCollateralOffered(e.target.value)}><option value="No">No (Collateral-Free)</option><option value="Collateral-Free via CGTMSE Guarantee">CGTMSE Guarantee</option><option value="Self Property Mortgaged">Yes (Self Property)</option><option value="Third Party Guarantor">Yes (Third Party)</option></select></div>
                  <div><label className="paytm-form-label">Collateral Value (Rs.)</label><input type="number" className="paytm-form-control" value={collateralValue} onChange={e => setCollateralValue(e.target.value)} /></div>
                  <div><label className="paytm-form-label">FD / Insurance / KCC</label><input className="paytm-form-control" value={fdInsuranceDetails} onChange={e => setFdInsuranceDetails(e.target.value)} placeholder="e.g. KCC / FD 10L" /></div>
                  <div><label className="paytm-form-label">Land / Property (Rs.)</label><input type="number" className="paytm-form-control" value={landPropertyValue} onChange={e => setLandPropertyValue(e.target.value)} /></div>
                  <div><label className="paytm-form-label">Machinery (Rs.)</label><input type="number" className="paytm-form-control" value={machineryAssetValue} onChange={e => setMachineryAssetValue(e.target.value)} /></div>
                  <div><label className="paytm-form-label">Other Assets (Rs.)</label><input type="number" className="paytm-form-control" value={otherAssetValue} onChange={e => setOtherAssetValue(e.target.value)} /></div>
                  <div><label className="paytm-form-label">Liabilities (Rs.)</label><input type="number" className="paytm-form-control" value={totalLiabilities} onChange={e => setTotalLiabilities(e.target.value)} /></div>
                  <div><label className="paytm-form-label">Net Worth (Rs.)</label><input type="number" className="paytm-form-control" value={netWorthValue} onChange={e => setNetWorthValue(e.target.value)} /></div>
                </div>
              </div>

              {/* 5. Business Positioning & Personal Background */}
              <div style={{ marginBottom: '16px', background: '#F8FAFC', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#002970', marginBottom: '8px', textDecoration: 'underline' }}>5. Business Positioning &amp; Personal Background</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  <div><label className="paytm-form-label">Location Advantage</label><input className="paytm-form-control" value={locationAdvantage} onChange={e => setLocationAdvantage(e.target.value)} placeholder="Why this area/city?" /></div>
                  <div><label className="paytm-form-label">Market Tie-ups / Contracts</label><div style={{ display: 'flex', gap: '6px' }}><select className="paytm-form-control" style={{ width: '75px' }} value={marketTieups} onChange={e => setMarketTieups(e.target.value)}><option value="No">No</option><option value="Yes">Yes</option></select><input className="paytm-form-control" value={marketTieupDetails} onChange={e => setMarketTieupDetails(e.target.value)} placeholder="Details" /></div></div>
                  <div><label className="paytm-form-label">Personal Monthly Income (₹)</label><input type="number" className="paytm-form-control" value={monthlySelfIncome} onChange={e => setMonthlySelfIncome(e.target.value)} /></div>
                  <div><label className="paytm-form-label">Business Income (₹)</label><input type="number" className="paytm-form-control" value={businessAnnualIncome} onChange={e => setBusinessAnnualIncome(e.target.value)} /></div>
                  <div><label className="paytm-form-label">Family / Other Income (₹)</label><input type="number" className="paytm-form-control" value={familyOtherIncome} onChange={e => setFamilyOtherIncome(e.target.value)} /></div>
                  <div><label className="paytm-form-label">Dependents (Members)</label><input type="number" className="paytm-form-control" value={dependentsCount} onChange={e => setDependentsCount(e.target.value)} /></div>
                  <div><label className="paytm-form-label">Educational Qualification</label><input className="paytm-form-control" value={educationLevel} onChange={e => setEducationLevel(e.target.value)} placeholder="e.g. 12th / Graduate" /></div>
                  <div><label className="paytm-form-label">Past Business Experience</label><input className="paytm-form-control" value={pastExperienceYears} onChange={e => setPastExperienceYears(e.target.value)} placeholder="e.g. 10 Years / New Startup" /></div>
                </div>
                <div style={{ marginTop: '10px' }}>
                  <label className="paytm-form-label">Special Notes / Field Observations (e.g. Pehle koi loan nahi liya, Zameen dadaji ke name pe hai...)</label>
                  <textarea rows={2} className="paytm-form-control" value={consultantNotes} onChange={e => setConsultantNotes(e.target.value)} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <button type="button" disabled={savingScorecard} onClick={handleSaveScorecardToDb} style={{ padding: '11px 20px', background: '#16A34A', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontWeight: '800', cursor: 'pointer' }}>
                  {savingScorecard ? 'Saving...' : '✓ Save Score Card to Database'}
                </button>
                <button type="button" onClick={() => setShowBankPresentation(true)} style={{ padding: '11px 20px', background: '#002970', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontWeight: '800', cursor: 'pointer' }}>
                  Generate 11-Chapter Bank Presentation Brief →
                </button>
              </div>
            </div>
          )}

          {/* TAB 1: APPLICANT PROFILE */}
          {assessmentStep === 1 && (
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#002970', marginBottom: '16px' }}>
                Applicant &amp; Business Information
              </h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Select Existing Customer / Lead
                  </label>
                  <select
                    value={customerName}
                    onChange={(e) => handleCustomerSelect(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  >
                    {customerList.map(c => {
                      const cName = c.company_name || c.name;
                      const cCode = c.customer_code || `CUST-${c.id}`;
                      return (
                        <option key={c.id || cCode} value={cName}>
                          {cName} ({cCode})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Target Scheme / Bank Credit SOP
                  </label>
                  <select
                    value={targetScheme}
                    onChange={(e) => setTargetScheme(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  >
                    <option value="Bank Term Loan / CC Limit (Standard Bank SOP)">Bank Term Loan / CC Limit (Standard Bank SOP)</option>
                    <option value="NBFC / MSME Unsecured Business Loan SOP">NBFC / MSME Business Loan SOP</option>
                    <option value="All Schemes (Multi-Scheme Assessment)">All Schemes (Multi-Scheme Comparison)</option>
                    <option value="PMEGP (15%-35% Margin Money)">PMEGP Business Loan (15%–35% Subsidy)</option>
                    <option value="PMFME (Food & Agro Processing - 35%)">PMFME Food &amp; Agro Processing (35% up to ₹10L)</option>
                    <option value="MUDRA (Shishu / Kishor / Tarun)">Pradhan Mantri MUDRA Yojana (up to ₹20L)</option>
                    <option value="CGTMSE (Collateral-Free Term Loan)">CGTMSE Credit Guarantee (up to ₹5 Cr)</option>
                    <option value="State Industrial Subsidy (RIPS)">State Capital &amp; Interest Subsidy (RIPS)</option>
                    <option value="Stand-Up India (SC/ST/Women)">Stand-Up India Green-Field Loan</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Registered Mobile Number
                  </label>
                  <input
                    type="text"
                    value={applicantMobile}
                    onChange={(e) => setApplicantMobile(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    State / UT
                  </label>
                  <input
                    type="text"
                    value={applicantState}
                    onChange={(e) => setApplicantState(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    District
                  </label>
                  <input
                    type="text"
                    value={applicantDistrict}
                    onChange={(e) => setApplicantDistrict(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAssessmentStep(2)}
                style={{ padding: '10px 20px', background: '#00BAF2', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}
              >
                Continue to Social &amp; Area Demographics →
              </button>
            </div>
          )}

          {/* TAB 2: SOCIAL & DEMOGRAPHIC */}
          {assessmentStep === 2 && (
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#002970', marginBottom: '16px' }}>
                Social Category &amp; Location Parameters
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Gender of Key Promoter
                  </label>
                  <select
                    value={applicantGender}
                    onChange={(e) => setApplicantGender(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female (Eligible for 35% Subsidy &amp; Stand-Up India)</option>
                    <option value="Transgender">Transgender</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Social Category Classification
                  </label>
                  <select
                    value={socialCategory}
                    onChange={(e) => setSocialCategory(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  >
                    <option value="Special">Special (SC / ST / OBC / Minority / Ex-Servicemen / Divyang)</option>
                    <option value="General">General Category</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Unit Location Type
                  </label>
                  <select
                    value={locationType}
                    onChange={(e) => setLocationType(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  >
                    <option value="Rural">Rural Area (35% Special Subsidy / 25% General)</option>
                    <option value="Urban">Urban Area (25% Special Subsidy / 15% General)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Education Qualification
                  </label>
                  <select
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  >
                    <option value="Graduate / Degree Holder">Graduate / Degree Holder</option>
                    <option value="12th Passed">12th Passed</option>
                    <option value="10th Passed">10th Passed</option>
                    <option value="8th Passed">8th Passed (Min requirement for PMEGP above ₹10L)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Family Members / Co-Applicants Count
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={familyMembersCount}
                    onChange={(e) => setFamilyMembersCount(Number(e.target.value))}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Family / Partners CIBIL Status
                  </label>
                  <select
                    value={familyCibilStatus}
                    onChange={(e) => setFamilyCibilStatus(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  >
                    <option value="All Co-Applicants 730+ (Clean)">All Family / Co-Applicants 730+ (Clean)</option>
                    <option value="Mixed (680-729) — Acceptable">Mixed (680–729) — Acceptable</option>
                    <option value="1 Member Overdue / Settlement">1 Member Overdue / Needs Clarification</option>
                    <option value="N/A (Sole Applicant)">N/A (Sole Proprietor Only)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setAssessmentStep(1)}
                  style={{ padding: '10px 18px', background: '#F1F5F9', color: '#475569', border: '1px solid #CBD5E1', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => setAssessmentStep(3)}
                  style={{ padding: '10px 20px', background: '#00BAF2', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}
                >
                  Continue to Enterprise Profile →
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: ENTERPRISE PROFILE */}
          {assessmentStep === 3 && (
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#002970', marginBottom: '16px' }}>
                Enterprise &amp; Constitution Profile
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Entity Legal Constitution
                  </label>
                  <select
                    value={constitution}
                    onChange={(e) => setConstitution(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  >
                    <option value="Private Limited">Private Limited Company</option>
                    <option value="LLP">Limited Liability Partnership (LLP)</option>
                    <option value="Proprietorship">Sole Proprietorship</option>
                    <option value="Partnership">Registered Partnership Firm</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Activity Sector
                  </label>
                  <select
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  >
                    <option value="Manufacturing">Manufacturing / Processing (Max ₹50L PMEGP)</option>
                    <option value="Service Sector">Service Sector (Max ₹20L PMEGP)</option>
                    <option value="Trading">Trading / Business (Eligible under MUDRA)</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                  Industry Vertical
                </label>
                <select
                  value={industrySector}
                  onChange={(e) => setIndustrySector(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                >
                  <option value="Agro & Food Processing">Agro &amp; Food Processing Industry</option>
                  <option value="Engineering & Metal Fabrication">Engineering &amp; Metal Fabrication</option>
                  <option value="Textiles, Apparels & Garments">Textiles, Apparels &amp; Garments</option>
                  <option value="Solar & Renewable Energy">Solar &amp; Renewable Energy Equipment</option>
                  <option value="Healthcare & Pharmaceuticals">Healthcare &amp; Diagnostics</option>
                  <option value="Packaging & Paper Products">Packaging &amp; Corrugated Paper</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setAssessmentStep(2)}
                  style={{ padding: '10px 18px', background: '#F1F5F9', color: '#475569', border: '1px solid #CBD5E1', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => setAssessmentStep(4)}
                  style={{ padding: '10px 20px', background: '#00BAF2', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}
                >
                  Continue to Financial Estimates →
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: FINANCIAL ESTIMATES */}
          {assessmentStep === 4 && (
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#002970', marginBottom: '16px' }}>
                Project Cost &amp; Debt Viability Estimates
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Term Loan (TL) — Machinery (₹)
                  </label>
                  <input
                    type="number"
                    value={machineryCost}
                    onChange={(e) => setMachineryCost(Number(e.target.value))}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Term Loan (TL) — Shed / Civil (₹)
                  </label>
                  <input
                    type="number"
                    value={buildingCost}
                    onChange={(e) => setBuildingCost(Number(e.target.value))}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Working Capital (WC) / CC Limit (₹)
                  </label>
                  <input
                    type="number"
                    value={workingCapital}
                    onChange={(e) => setWorkingCapital(Number(e.target.value))}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              <div style={{ background: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: '700', color: '#002970' }}>
                <span>Total Term Loan (TL): ₹{((machineryCost + buildingCost) / 100000).toFixed(2)} Lakhs</span>
                <span>Working Capital (WC): ₹{(workingCapital / 100000).toFixed(2)} Lakhs</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Existing Running Loan?
                  </label>
                  <select
                    value={hasExistingLoan}
                    onChange={(e) => setHasExistingLoan(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  >
                    <option value="No">No Existing Loan (Fresh Applicant)</option>
                    <option value="Yes">Yes — Existing Business / Personal Loan Running</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Existing Loan Outstanding Amount (₹)
                  </label>
                  <input
                    type="number"
                    value={existingLoanAmount}
                    onChange={(e) => setExistingLoanAmount(Number(e.target.value))}
                    disabled={hasExistingLoan === 'No'}
                    placeholder="0"
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem', background: hasExistingLoan === 'No' ? '#F8FAFC' : '#FFFFFF' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Applicant CIBIL Score Band
                  </label>
                  <select
                    value={cibilScoreBand}
                    onChange={(e) => setCibilScoreBand(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  >
                    <option value="750+ (Prime Grade)">750+ (Prime Grade - Zero Red Flags)</option>
                    <option value="700-749 (Standard)">700-749 (Standard Acceptable)</option>
                    <option value="650-699 (Borderline)">650-699 (Borderline - Requires Review)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Collateral Security Type
                  </label>
                  <select
                    value={collateralOffered}
                    onChange={(e) => setCollateralOffered(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.88rem' }}
                  >
                    <option value="No">No Collateral (Unsecured)</option>
                    <option value="Collateral-Free via CGTMSE Guarantee">Collateral-Free via CGTMSE Guarantee</option>
                    <option value="Self Property Mortgaged">Residential / Industrial Property</option>
                    <option value="Third Party Guarantor">Third Party Guarantor</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setAssessmentStep(3)}
                  style={{ padding: '10px 18px', background: '#F1F5F9', color: '#475569', border: '1px solid #CBD5E1', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => setAssessmentStep(5)}
                  style={{ padding: '10px 20px', background: '#00BAF2', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}
                >
                  Continue to Document Readiness →
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: DOCUMENT READINESS */}
          {assessmentStep === 5 && (
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#002970', marginBottom: '16px' }}>
                Document Readiness &amp; KYC Verification Check
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                {[
                  { key: 'aadhaarPan', label: 'Aadhaar & PAN Cards' },
                  { key: 'udyamRegistration', label: 'Udyam Registration Certificate' },
                  { key: 'detailedProjectReport', label: 'Bank Viable DPR Report' },
                  { key: 'machineryQuotations', label: 'Machinery Quotations & Invoices' },
                  { key: 'bankStatements', label: '6 Months Current Bank Statement' },
                  { key: 'itrFinancials', label: 'Last 2 Years ITR / Balance Sheet' },
                  { key: 'landRecordsLease', label: 'Factory Land Title / Lease Deed' }
                ].map(d => (
                  <label key={d.key} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0', cursor: 'pointer', fontSize: '0.86rem' }}>
                    <input 
                      type="checkbox"
                      checked={docReadiness[d.key]}
                      onChange={(e) => setDocReadiness({ ...docReadiness, [d.key]: e.target.checked })}
                    />
                    <span style={{ fontWeight: '600', color: '#1E293B' }}>{d.label}</span>
                  </label>
                ))}
                {extraDocs.map((ed, idx) => (
                  <label key={`extra-${idx}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', background: '#F0F9FF', borderRadius: '8px', border: '1px solid #BAE6FD', cursor: 'pointer', fontSize: '0.86rem' }}>
                    <input 
                      type="checkbox"
                      checked={ed.checked}
                      onChange={(e) => {
                        const updated = [...extraDocs];
                        updated[idx].checked = e.target.checked;
                        setExtraDocs(updated);
                      }}
                    />
                    <span style={{ fontWeight: '600', color: '#002970' }}>{ed.name}</span>
                  </label>
                ))}
              </div>

              {/* Add Additional Document */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                <input
                  type="text"
                  placeholder="Add additional required document (e.g. Mandi License, GST, Pollution NOC)..."
                  value={newExtraDoc}
                  onChange={(e) => setNewExtraDoc(e.target.value)}
                  style={{ flex: 1, padding: '9px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newExtraDoc.trim()) return;
                    setExtraDocs([...extraDocs, { name: newExtraDoc.trim(), checked: true }]);
                    setNewExtraDoc('');
                  }}
                  style={{ padding: '9px 14px', background: '#002970', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  + Add Document
                </button>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setAssessmentStep(4)}
                  style={{ padding: '10px 18px', background: '#F1F5F9', color: '#475569', border: '1px solid #CBD5E1', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => setAssessmentStep(6)}
                  style={{ padding: '10px 22px', background: '#00BAF2', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontWeight: '800', cursor: 'pointer' }}
                >
                  Continue to Bank Profile &amp; Assets →
                </button>
              </div>
            </div>
          )}

          {/* TAB 6: BANK PROFILE, ASSETS, BUSINESS POSITIONING & PERSONAL BACKGROUND */}
          {assessmentStep === 6 && (
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#002970', marginBottom: '6px' }}>
                Bank Presentation Intake (Assets, Positioning &amp; Family Profile)
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: '16px' }}>
                Fill client details collected on the Score Card form to generate the 11-Chapter Bank Presentation &amp; Eligibility Brief.
              </p>

              {/* Group A: Credit, Banking & Existing Business */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Firm / Business Name</label>
                  <input type="text" value={firmName} onChange={e => setFirmName(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Father / Husband Name</label>
                  <input type="text" placeholder="S/o or W/o..." value={guardianName} onChange={e => setGuardianName(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Exact CIBIL Score</label>
                  <input type="text" value={exactCibilScore} onChange={e => setExactCibilScore(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Any DPD / Settlement?</label>
                  <select value={anyDpdSettlement} onChange={e => setAnyDpdSettlement(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }}>
                    <option value="No">No (Clean Track)</option>
                    <option value="Yes">Yes (Explain in Notes)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Bank Accounts (Saving / Current / Salary)</label>
                  <input type="text" value={bankAccountDetails} onChange={e => setBankAccountDetails(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Premises &amp; Project Nature</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <select value={premisesType} onChange={e => setPremisesType(e.target.value)} style={{ flex: 1, padding: '8px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.82rem' }}>
                      <option value="Own">Own</option>
                      <option value="Rental">Rental</option>
                    </select>
                    <select value={projectNature} onChange={e => setProjectNature(e.target.value)} style={{ flex: 1, padding: '8px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.82rem' }}>
                      <option value="Existing Expansion">Expansion</option>
                      <option value="New Startup">New Startup</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Existing Working Investment (₹)</label>
                  <input type="number" value={existingInvestment} onChange={e => setExistingInvestment(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Latest Turnover (₹)</label>
                  <input type="number" value={latestTurnover} onChange={e => setLatestTurnover(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>ITR Filed (Years)</label>
                  <input type="text" placeholder="e.g. 3 Years / No" value={itrYearsFiled} onChange={e => setItrYearsFiled(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>GST Filing Status</label>
                  <select value={gstFiledStatus} onChange={e => setGstFiledStatus(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }}>
                    <option value="Yes (Regular)">Yes (Regular)</option>
                    <option value="Yes (Composition)">Yes (Composition)</option>
                    <option value="No">No GST</option>
                  </select>
                </div>
              </div>

              {/* Group B: Assets & Collateral (With Proof) */}
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '12px', marginBottom: '14px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#002970', marginBottom: '10px' }}>Assets, Collateral &amp; Liabilities (₹)</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: '600', color: '#475569' }}>Land / Property (₹)</label>
                    <input type="number" value={landPropertyValue} onChange={e => setLandPropertyValue(e.target.value)} style={{ width: '100%', padding: '7px', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '0.82rem' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: '600', color: '#475569' }}>Machinery (₹)</label>
                    <input type="number" value={machineryAssetValue} onChange={e => setMachineryAssetValue(e.target.value)} style={{ width: '100%', padding: '7px', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '0.82rem' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: '600', color: '#475569' }}>Furniture/Comp/Other (₹)</label>
                    <input type="number" value={otherAssetValue} onChange={e => setOtherAssetValue(e.target.value)} style={{ width: '100%', padding: '7px', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '0.82rem' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: '600', color: '#475569' }}>FD / RD / Insurance (₹)</label>
                    <input type="number" value={fdRdValue} onChange={e => setFdRdValue(e.target.value)} style={{ width: '100%', padding: '7px', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '0.82rem' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: '600', color: '#475569' }}>Liabilities / Karz (₹)</label>
                    <input type="number" value={totalLiabilities} onChange={e => setTotalLiabilities(e.target.value)} style={{ width: '100%', padding: '7px', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '0.82rem' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: '600', color: '#475569' }}>Total Net Worth (₹)</label>
                    <input type="number" value={netWorthValue} onChange={e => setNetWorthValue(e.target.value)} style={{ width: '100%', padding: '7px', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '0.82rem' }} />
                  </div>
                </div>
              </div>

              {/* Group C: Business Positioning, Income Proof & Personal Background */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Location Advantage (Why this city/area?)</label>
                  <input type="text" value={locationAdvantage} onChange={e => setLocationAdvantage(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Market Tie-ups / Agency Contracts</label>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <select value={marketTieups} onChange={e => setMarketTieups(e.target.value)} style={{ width: '80px', padding: '8px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.82rem' }}>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                    <input type="text" placeholder="Agency / Tie-up details" value={marketTieupDetails} onChange={e => setMarketTieupDetails(e.target.value)} style={{ flex: 1, padding: '8px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.82rem' }} />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Monthly Self Income (₹)</label>
                  <input type="number" value={monthlySelfIncome} onChange={e => setMonthlySelfIncome(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Annual Business Income (₹)</label>
                  <input type="number" value={businessAnnualIncome} onChange={e => setBusinessAnnualIncome(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Family / Other Monthly Income (₹)</label>
                  <input type="number" value={familyOtherIncome} onChange={e => setFamilyOtherIncome(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Dependents &amp; Past Experience</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input type="number" placeholder="Dependents" value={dependentsCount} onChange={e => setDependentsCount(e.target.value)} style={{ width: '80px', padding: '8px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.82rem' }} />
                    <input type="text" placeholder="e.g. 10 Years Exp / New" value={pastExperienceYears} onChange={e => setPastExperienceYears(e.target.value)} style={{ flex: 1, padding: '8px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.82rem' }} />
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                  Consultant Field Notes (e.g. Pehle koi loan nahi liya, Zameen dadaji ke naam pe hai...)
                </label>
                <textarea
                  rows={2}
                  value={consultantNotes}
                  onChange={e => setConsultantNotes(e.target.value)}
                  placeholder="Enter key observations for the Bank Presentation..."
                  style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setAssessmentStep(5)}
                  style={{ padding: '10px 18px', background: '#F1F5F9', color: '#475569', border: '1px solid #CBD5E1', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => setShowBankPresentation(true)}
                  style={{ padding: '10px 22px', background: '#002970', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontWeight: '800', cursor: 'pointer' }}
                >
                  Generate 11-Chapter Bank Presentation Report →
                </button>
              </div>
            </div>
          )}

          {/* STEP 8: 100-POINT SCORECARD BREAKDOWN */}
          {assessmentStep === 8 && (
            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #F1F5F9', paddingBottom: '14px', marginBottom: '18px' }}>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#002970', margin: 0 }}>
                    100-Point MSME Credit &amp; Subsidy Scorecard
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
                    Live weighted evaluation across Promoter, Financials, CIBIL &amp; Scheme Readiness
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.75rem', fontWeight: '900', color: totalScorecardPoints >= 75 ? '#16A34A' : totalScorecardPoints >= 55 ? '#008BCB' : '#D97706' }}>
                    {totalScorecardPoints} / 100
                  </div>
                  <div style={{ fontSize: '0.75rem', fontWeight: '700', color: '#475569' }}>{riskBand}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div style={{ padding: '12px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Applicant / Firm</div>
                  <div style={{ fontWeight: '700', color: '#002970' }}>{firmName || customerName || 'Not Specified'}</div>
                </div>
                <div style={{ padding: '12px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Total Project Cost &amp; Subsidy</div>
                  <div style={{ fontWeight: '700', color: '#16A34A' }}>₹{totalProjectCost.toLocaleString('en-IN')} ({pmegpSubsidyPercent}% Subsidy)</div>
                </div>
                <div style={{ padding: '12px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>CIBIL &amp; Repayment Status</div>
                  <div style={{ fontWeight: '700', color: '#002970' }}>{exactCibilScore || 'N/A'} • {loanRepaymentStatus}</div>
                </div>
                <div style={{ padding: '12px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Eligibility Assessment Fee</div>
                  <div style={{ fontWeight: '700', color: '#002970' }}>₹{eligibilityFee.toLocaleString('en-IN')} ({totalProjectCost < 1000000 ? '< ₹10L Slab' : '≥ ₹10L Slab'})</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button type="button" onClick={() => setAssessmentStep(0)} style={{ padding: '10px 18px', background: '#F1F5F9', color: '#002970', border: '1px solid #CBD5E1', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>
                  ← Back to Full Intake Sheet
                </button>
                <button type="button" onClick={() => setShowBankPresentation(true)} style={{ padding: '10px 18px', background: '#002970', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>
                  Open 11-Chapter Bank Brief
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Right Column: Multi-Scheme Recommendation Matrix & Scorecard */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
          
          {/* Bank Credit & Eligibility Summary */}
          <div style={{
            background: 'linear-gradient(135deg, #002970 0%, #001845 100%)',
            color: '#FFFFFF',
            borderRadius: '16px',
            padding: '22px',
            boxShadow: '0 8px 24px rgba(0,41,112,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ background: '#00BAF2', color: '#FFFFFF', padding: '4px 10px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: '800', textTransform: 'uppercase' }}>
                Bank Credit &amp; Eligibility Summary
              </span>
              <span style={{ fontSize: '0.82rem', color: '#93C5FD', fontWeight: 700 }}>{preferredBank}</span>
            </div>

            <div style={{ margin: '12px 0 14px' }}>
              <label style={{ display: 'block', fontSize: '0.74rem', color: '#93C5FD', marginBottom: '4px', fontWeight: 600 }}>
                Target Loan / Scheme Category (Optional)
              </label>
              <select
                value={targetScheme}
                onChange={e => setTargetScheme(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.25)', background: 'rgba(255,255,255,0.12)', color: '#FFFFFF', fontSize: '0.85rem', fontWeight: 700 }}
              >
                <option value="Business Term Loan / CC-OD (Bank Appraisal)" style={{ color: '#0F172A' }}>Business Term Loan / CC-OD (Bank Appraisal)</option>
                <option value="All Schemes (Multi-Scheme Assessment)" style={{ color: '#0F172A' }}>Multi-Scheme / Custom Bank Proposal</option>
                <option value="PMEGP Subsidy Loan Scheme" style={{ color: '#0F172A' }}>PMEGP Subsidy Loan Scheme</option>
                <option value="PMMY MUDRA Loan" style={{ color: '#0F172A' }}>PMMY MUDRA Loan</option>
                <option value="CGTMSE Collateral-Free Credit" style={{ color: '#0F172A' }}>CGTMSE Collateral-Free Credit</option>
                <option value="State Govt Enterprise / Nari Shakti Scheme" style={{ color: '#0F172A' }}>State Govt Enterprise / Nari Shakti Scheme</option>
              </select>
            </div>

            {/* Matrix details */}
            <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '10px', padding: '14px', marginBottom: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <div style={{ fontSize: '0.74rem', color: '#93C5FD' }}>Total Project Cost</div>
                <div style={{ fontSize: '1.15rem', fontWeight: '800', color: '#FFFFFF' }}>₹{(totalProjectCost / 100000).toFixed(2)} Lakhs</div>
              </div>

              <div>
                <div style={{ fontSize: '0.74rem', color: '#93C5FD' }}>Proposed Bank Loan</div>
                <div style={{ fontSize: '1.15rem', fontWeight: '800', color: '#86EFAC' }}>
                  ₹{(bankTermLoanAmount / 100000).toFixed(2)} Lakhs
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.74rem', color: '#93C5FD' }}>Own Contribution</div>
                <div style={{ fontSize: '1.05rem', fontWeight: '700' }}>{promoterContributionPercent}% (₹{(promoterContributionAmount / 100000).toFixed(2)}L)</div>
              </div>

              <div>
                <div style={{ fontSize: '0.74rem', color: '#93C5FD' }}>Assessment Fee Slab</div>
                <div style={{ fontSize: '1.05rem', fontWeight: '700', color: '#FDE68A' }}>₹{eligibilityFee.toLocaleString('en-IN')}</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <a
                href={activeScorecardCode ? getApiUrl(`api/v1/generate_pdf.php?type=scorecard&id=${encodeURIComponent(activeScorecardCode)}&mode=inline`) : '#'}
                onClick={(e) => {
                  if (!activeScorecardCode) {
                    e.preventDefault();
                    showToast('Please save the Score Card to DB first to view the PDF.', 'warning');
                  }
                }}
                target="_blank"
                rel="noreferrer"
                style={{
                  flex: 1,
                  padding: '10px',
                  background: '#00BAF2',
                  color: '#FFFFFF',
                  textAlign: 'center',
                  borderRadius: '8px',
                  fontWeight: '700',
                  fontSize: '0.86rem',
                  textDecoration: 'none'
                }}
              >
                View Assessment PDF
              </a>
              <button
                type="button"
                onClick={() => {
                  try {
                    const key = `dus_customer_eligibility_${customerCode}`;
                    localStorage.setItem(key, JSON.stringify({
                      customerName,
                      customerCode,
                      targetScheme,
                      totalProjectCost,
                      termLoan: machineryCost + buildingCost,
                      workingCapital,
                      pmegpSubsidyPercent,
                      pmegpSubsidyAmount,
                      totalScorecardPoints,
                      familyMembersCount,
                      familyCibilStatus,
                      hasExistingLoan,
                      existingLoanAmount,
                      updatedAt: new Date().toISOString()
                    }));
                  } catch (e) {}
                  showToast(`Assessment (${totalScorecardPoints}/100) saved to ${customerName} (${customerCode})`, 'success');
                }}
                style={{
                  padding: '10px 16px',
                  background: 'rgba(255,255,255,0.15)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '600',
                  fontSize: '0.86rem',
                  cursor: 'pointer'
                }}
              >
                Save to Customer
              </button>
            </div>
          </div>

          {/* Auto-Calculated Eligibility Fee, Document Rates & PhonePe Payment Link */}
          <div style={{ background: '#FFFFFF', borderRadius: '14px', border: '2px solid #BAE6FD', padding: '20px', boxShadow: '0 4px 16px rgba(0, 186, 242, 0.08)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: '800', color: '#007AA6', textTransform: 'uppercase' }}>
                  Automated Billing &amp; PhonePe Payment Link
                </span>
                <h4 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', margin: '2px 0 0' }}>
                  Eligibility Fee &amp; Document Preparation Invoice
                </h4>
              </div>
              <span style={{ fontSize: '1.35rem', fontWeight: '900', color: '#16A34A' }}>
                ₹{totalInvoiceAmount.toLocaleString('en-IN')}
              </span>
            </div>

            {/* Eligibility Fee Rule Display */}
            <div style={{ background: '#F0F9FF', borderRadius: '8px', padding: '10px 12px', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem' }}>
              <div>
                <strong style={{ color: '#002970' }}>Eligibility Check Fee</strong>
                <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  {totalProjectCost < 1000000 ? 'Project < ₹10 Lakhs Slab (₹2,100)' : 'Project ≥ ₹10 Lakhs Slab (₹5,100)'}
                </div>
              </div>
              <strong style={{ color: '#002970', fontSize: '0.95rem' }}>₹{eligibilityFee.toLocaleString('en-IN')}</strong>
            </div>

            {/* Document Add-on Rates */}
            <div style={{ fontSize: '0.76rem', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
              Optional Document Preparation Add-ons (Auto-added to Invoice):
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '14px' }}>
              {docAddons.map((d, idx) => (
                <label
                  key={d.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '6px 8px',
                    borderRadius: '6px',
                    background: d.selected ? '#E0F6FD' : '#F8FAFC',
                    border: '1px solid',
                    borderColor: d.selected ? '#00BAF2' : '#E2E8F0',
                    cursor: 'pointer',
                    fontSize: '0.76rem'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: d.selected ? '700' : '500', color: '#002970' }}>
                    <input
                      type="checkbox"
                      checked={d.selected}
                      onChange={(e) => {
                        const next = [...docAddons];
                        next[idx].selected = e.target.checked;
                        setDocAddons(next);
                      }}
                    />
                    {d.name}
                  </span>
                  <strong style={{ color: '#007AA6' }}>₹{d.rate}</strong>
                </label>
              ))}
            </div>

            <button
              type="button"
              disabled={generatingLink}
              onClick={handleGenerateInvoiceAndLink}
              style={{
                width: '100%',
                padding: '11px',
                background: '#002970',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                fontWeight: '800',
                fontSize: '0.86rem',
                cursor: generatingLink ? 'not-allowed' : 'pointer'
              }}
            >
              {generatingLink ? 'Generating Invoice & PhonePe Link...' : `Generate Invoice & PhonePe Payment Link (₹${totalInvoiceAmount.toLocaleString('en-IN')})`}
            </button>

            {generatedInvoice && (
              <div style={{ marginTop: '12px', padding: '12px', background: '#F0FDF4', border: '1px solid #86EFAC', borderRadius: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <strong style={{ color: '#166534', fontSize: '0.84rem' }}>Invoice: {generatedInvoice.id}</strong>
                  <span style={{ fontSize: '0.72rem', fontWeight: '700', color: '#16A34A' }}>
                    {generatedInvoice.isLivePhonepe ? '✓ Live PhonePe Link Ready' : '✓ Payment Link Ready'}
                  </span>
                </div>
                <div style={{ fontSize: '0.74rem', color: '#334155', wordBreak: 'break-all', background: '#FFFFFF', padding: '6px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', marginBottom: '8px' }}>
                  {generatedInvoice.paymentUrl}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText?.(generatedInvoice.paymentUrl);
                      showToast('Payment Link copied!', 'success');
                    }}
                    style={{ flex: 1, padding: '7px', borderRadius: '6px', border: '1px solid #16A34A', background: '#FFFFFF', color: '#166534', fontWeight: '700', fontSize: '0.76rem', cursor: 'pointer' }}
                  >
                    Copy Link
                  </button>
                  <a
                    href={`https://wa.me/91${applicantMobile.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`Namaste ${customerName}, your Digital Udyog Seva Invoice ${generatedInvoice.id} for ₹${generatedInvoice.totalAmount.toLocaleString('en-IN')} is ready. Pay securely via PhonePe: ${generatedInvoice.paymentUrl}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ flex: 1, padding: '7px', borderRadius: '6px', background: '#25D366', color: '#FFFFFF', fontWeight: '700', fontSize: '0.76rem', textAlign: 'center', textDecoration: 'none' }}
                  >
                    Send on WhatsApp
                  </a>
                  <a
                    href={generatedInvoice.paymentUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ flex: 1, padding: '7px', borderRadius: '6px', background: '#5F259F', color: '#FFFFFF', fontWeight: '700', fontSize: '0.76rem', textAlign: 'center', textDecoration: 'none' }}
                  >
                    Pay via PhonePe
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Alternative Scheme Cards */}
          <div style={{ background: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '20px' }}>
            <h4 style={{ fontSize: '0.98rem', fontWeight: '800', color: '#002970', margin: '0 0 14px 0' }}>
              Alternative Government Scheme Matches
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Scheme 2: MUDRA */}
              <div style={{ border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px', background: '#F8FAFC' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontWeight: '700', color: '#002970', fontSize: '0.92rem' }}>Pradhan Mantri MUDRA Yojana (Tarun)</div>
                  <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#16A34A', background: '#DCFCE7', padding: '3px 8px', borderRadius: '12px' }}>Eligible</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>
                  Up to ₹10.00 Lakhs collateral-free credit for expansion with concessional interest rate.
                </div>
              </div>

              {/* Scheme 3: CGTMSE */}
              <div style={{ border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px', background: '#F8FAFC' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontWeight: '700', color: '#002970', fontSize: '0.92rem' }}>CGTMSE Collateral-Free Guarantee</div>
                  <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#008BCB', background: '#E0F2FE', padding: '3px 8px', borderRadius: '12px' }}>High Match</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>
                  Up to ₹5.00 Crore credit guarantee cover without third-party asset mortgage.
                </div>
              </div>

              {/* Scheme 4: State Industrial Subsidy */}
              <div style={{ border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px', background: '#F8FAFC' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontWeight: '700', color: '#002970', fontSize: '0.92rem' }}>State MSME Capital Investment Subsidy</div>
                  <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#7C3AED', background: '#EDE9FE', padding: '3px 8px', borderRadius: '12px' }}>State Policy</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>
                  25% capital subsidy + 5% interest subvention for agro manufacturing in industrial zones.
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* 11-Chapter Bank Presentation & Loan Eligibility Report Modal */}
      <BankPresentationModal
        isOpen={showBankPresentation}
        onClose={() => setShowBankPresentation(false)}
        data={{
          customerName,
          firmName,
          guardianName,
          applicantMobile,
          whatsappNo,
          applicantEmail,
          alreadyBusinessActivity,
          businessAddress,
          pastSubsidyAvailed,
          pastLoanAmount,
          presentLoanDetails,
          applicantAge,
          applicantGender,
          socialCategory,
          educationLevel,
          familyMembersCount,
          dependentsCount,
          pastExperienceYears,
          applicantDistrict,
          applicantState,
          locationType,
          constitution,
          activityType,
          industrySector,
          premisesType,
          existingInvestment,
          projectNature,
          proposedProjectTitle,
          machineryCost,
          buildingCost,
          workingCapital,
          totalProjectCost,
          bankTermLoanAmount,
          promoterContributionAmount,
          promoterContributionPercent,
          pmegpSubsidyAmount,
          pmegpSubsidyPercent,
          expectedAnnualTurnover,
          expectedNetProfitMargin,
          dscrRatio,
          preferredBank,
          bankAccountDetails,
          exactCibilScore,
          cibilScoreBand,
          anyDpdSettlement,
          hasExistingLoan,
          existingLoanAmount,
          loanRepaymentStatus,
          currentMonthlyEmi,
          itrYearsFiled,
          gstFiledStatus,
          latestTurnover,
          collateralOffered,
          collateralValue,
          collateralDetails,
          fdRdValue,
          fdInsuranceDetails,
          landPropertyValue,
          machineryAssetValue,
          otherAssetValue,
          totalLiabilities,
          netWorthValue,
          locationAdvantage,
          marketTieups,
          marketTieupDetails,
          monthlySelfIncome,
          businessAnnualIncome,
          familyOtherIncome,
          familyIncomeSource,
          consultantNotes,
          targetScheme,
          totalScorecardPoints,
          riskBand
        }}
      />

    </div>
  );
};
