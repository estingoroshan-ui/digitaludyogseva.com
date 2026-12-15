<?php
/**
 * REST API Endpoint: Generate & Stream Authentic Enterprise PDFs
 * Handles Invoices, Receipts, Payslips, Scorecards, and Quotations.
 * Direct compliance with PDF-1.4 format; outputs valid application/pdf binary streams.
 */

require_once __DIR__ . '/../../db.php';
require_once __DIR__ . '/../../classes/PdfInvoiceGenerator.php';

$type = strtolower($_GET['type'] ?? 'invoice');
$id = $_GET['id'] ?? 1;
$mode = $_GET['mode'] ?? 'inline'; // 'inline' for preview, 'download' for file attachment

try {
    $generator = new PdfInvoiceGenerator();
    $pdfBinary = '';
    $filename = 'document.pdf';

    switch ($type) {
        // =====================================================================
        // INVOICES & PROFORMA
        // =====================================================================
        case 'invoice':
        case 'tax_invoice':
        case 'proforma_invoice':
        case 'quotation':
            $isProforma = ($type === 'proforma_invoice' || $type === 'quotation');
            $dbInv = null;
            if ($pdo) {
                try {
                    $stmt = $pdo->prepare("SELECT * FROM invoices WHERE id = ? OR invoice_no = ? LIMIT 1");
                    $stmt->execute([$id, $id]);
                    $dbInv = $stmt->fetch(PDO::FETCH_ASSOC);
                    if (!$dbInv && $isProforma) {
                        $eStmt = $pdo->prepare("SELECT *, estimate_no AS invoice_no FROM estimates WHERE id = ? OR estimate_no = ? LIMIT 1");
                        $eStmt->execute([$id, $id]);
                        $dbInv = $eStmt->fetch(PDO::FETCH_ASSOC);
                    }
                } catch (Throwable $e) {}
            }

            if (!$dbInv) {
                throw new Exception("Invoice record not found for ID: {$id}");
            }

            $totalAmt = (float)($dbInv['total_amount'] ?? 0);
            $subAmt = (float)($dbInv['subtotal'] ?? 0);
            if ($subAmt <= 0 && $totalAmt > 0) {
                $subAmt = round($totalAmt / 1.18, 2);
            }
            $serviceName = !empty($dbInv['service_name']) ? $dbInv['service_name'] : 'MSME Loan & Subsidy Consultancy Services';

            $invoice = [
                'invoice_no' => !empty($dbInv['invoice_no']) ? $dbInv['invoice_no'] : ('INV-' . $dbInv['id']),
                'date' => !empty($dbInv['created_at']) ? date('d-m-Y', strtotime($dbInv['created_at'])) : date('d-m-Y'),
                'due_date' => !empty($dbInv['due_date']) ? date('d-m-Y', strtotime($dbInv['due_date'])) : date('d-m-Y', strtotime('+15 days')),
                'total_amount' => $totalAmt,
                'subtotal' => $subAmt,
                'service_name' => $serviceName,
                'items' => [
                    ['desc' => $serviceName, 'sac' => '998311', 'amount' => $subAmt, 'gst_rate' => 18]
                ]
            ];

            $dbCust = null;
            if ($pdo) {
                try {
                    if (!empty($dbInv['customer_id'])) {
                        $cStmt = $pdo->prepare("SELECT * FROM customers WHERE id = ? LIMIT 1");
                        $cStmt->execute([$dbInv['customer_id']]);
                        $dbCust = $cStmt->fetch(PDO::FETCH_ASSOC);
                    }
                    if (!$dbCust && !empty($dbInv['customer_name'])) {
                        $cStmt = $pdo->prepare("SELECT * FROM customers WHERE name = ? OR company_name = ? LIMIT 1");
                        $cStmt->execute([$dbInv['customer_name'], $dbInv['customer_name']]);
                        $dbCust = $cStmt->fetch(PDO::FETCH_ASSOC);
                    }
                } catch (Throwable $e) {}
            }

            $custName = $dbCust['company_name'] ?? $dbCust['name'] ?? ($dbInv['customer_name'] ?: 'Valued Customer');
            $customer = [
                'name' => $custName,
                'company_name' => $dbCust['company_name'] ?? $custName,
                'gstin' => !empty($dbCust['gstin']) ? $dbCust['gstin'] : 'N/A',
                'city' => !empty($dbCust['city']) ? $dbCust['city'] : '-',
                'state' => !empty($dbCust['state']) ? $dbCust['state'] : '-',
                'mobile' => !empty($dbCust['mobile']) ? $dbCust['mobile'] : (!empty($dbCust['phone']) ? $dbCust['phone'] : '-'),
                'address' => !empty($dbCust['address']) ? $dbCust['address'] : (!empty($dbCust['city']) ? ($dbCust['city'] . (!empty($dbCust['state']) ? ', ' . $dbCust['state'] : '')) : '-')
            ];

            $pdfBinary = $generator->generateInvoicePdf($invoice, $customer, $isProforma);
            $filename = ($isProforma ? 'Quotation-' : 'Invoice-') . $invoice['invoice_no'] . '.pdf';
            break;

        // =====================================================================
        // PAYMENT RECEIPTS
        // =====================================================================
        case 'receipt':
        case 'payment_receipt':
            $dbPay = null;
            if ($pdo) {
                try {
                    $stmt = $pdo->prepare("SELECT * FROM payments WHERE id = ? OR payment_code = ? LIMIT 1");
                    $stmt->execute([$id, $id]);
                    $dbPay = $stmt->fetch(PDO::FETCH_ASSOC);
                } catch (Throwable $e) {}
            }

            if (!$dbPay) {
                throw new Exception("Payment receipt not found for ID: {$id}");
            }

            $receipt = [
                'receipt_no' => !empty($dbPay['payment_code']) ? $dbPay['payment_code'] : ('RCT-' . $dbPay['id']),
                'date' => !empty($dbPay['payment_date']) ? date('d-m-Y', strtotime($dbPay['payment_date'])) : (!empty($dbPay['created_at']) ? date('d-m-Y', strtotime($dbPay['created_at'])) : date('d-m-Y')),
                'amount' => (float)($dbPay['amount'] ?? 0),
                'payment_mode' => !empty($dbPay['payment_mode']) ? $dbPay['payment_mode'] : 'Online / UPI',
                'reference_no' => !empty($dbPay['transaction_reference']) ? $dbPay['transaction_reference'] : ('TXN-' . $dbPay['id']),
                'invoice_no' => !empty($dbPay['invoice_no']) ? $dbPay['invoice_no'] : '-'
            ];

            $dbCust = null;
            if ($pdo) {
                try {
                    if (!empty($dbPay['customer_id'])) {
                        $cStmt = $pdo->prepare("SELECT * FROM customers WHERE id = ? LIMIT 1");
                        $cStmt->execute([$dbPay['customer_id']]);
                        $dbCust = $cStmt->fetch(PDO::FETCH_ASSOC);
                    } elseif (!empty($dbPay['customer_name'])) {
                        $cStmt = $pdo->prepare("SELECT * FROM customers WHERE name = ? OR company_name = ? LIMIT 1");
                        $cStmt->execute([$dbPay['customer_name'], $dbPay['customer_name']]);
                        $dbCust = $cStmt->fetch(PDO::FETCH_ASSOC);
                    }
                } catch (Throwable $e) {}
            }

            $custName = $dbCust['company_name'] ?? $dbCust['name'] ?? ($dbPay['customer_name'] ?: 'Valued Customer');
            $customer = [
                'name' => $custName,
                'company_name' => $custName,
                'city' => !empty($dbCust['city']) ? $dbCust['city'] : '-',
                'state' => !empty($dbCust['state']) ? $dbCust['state'] : '-'
            ];

            $pdfBinary = $generator->generateReceiptPdf($receipt, $customer);
            $filename = 'Receipt-' . $receipt['receipt_no'] . '.pdf';
            break;

        // =====================================================================
        // EMPLOYEE SALARY SLIP (PAYSLIP)
        // =====================================================================
        case 'payslip':
        case 'salary_slip':
            $dbEmp = null;
            if ($pdo) {
                try {
                    $stmt = $pdo->prepare("SELECT e.*, u.name AS user_name FROM employees e LEFT JOIN users u ON e.user_id = u.id WHERE e.id = ? OR e.employee_code = ? LIMIT 1");
                    $stmt->execute([$id, $id]);
                    $dbEmp = $stmt->fetch(PDO::FETCH_ASSOC);
                } catch (Throwable $e) {}
            }

            if (!$dbEmp) {
                throw new Exception("Employee record not found for ID: {$id}");
            }

            $salary = (float)($dbEmp['basic_salary'] ?? 0);
            $basic = round($salary * 0.60);
            $hra = round($salary * 0.25);
            $allowances = max(0, $salary - $basic - $hra);

            $payslip = [
                'month' => date('F Y'),
                'days_present' => 26,
                'total_days' => 26,
                'basic' => $basic,
                'hra' => $hra,
                'allowances' => $allowances,
                'pf' => 0,
                'pt' => 0,
                'tds' => 0
            ];

            $employee = [
                'emp_code' => !empty($dbEmp['employee_code']) ? $dbEmp['employee_code'] : ('EMP-' . $dbEmp['id']),
                'name' => !empty($dbEmp['name']) ? $dbEmp['name'] : (!empty($dbEmp['user_name']) ? $dbEmp['user_name'] : 'Staff Member'),
                'department' => !empty($dbEmp['department']) ? $dbEmp['department'] : 'Operations',
                'role' => !empty($dbEmp['designation']) ? $dbEmp['designation'] : 'Executive'
            ];

            $pdfBinary = $generator->generatePayslipPdf($payslip, $employee);
            $filename = 'Payslip-' . $employee['emp_code'] . '-' . date('M-Y') . '.pdf';
            break;

        // =====================================================================
        // SCORECARD & ELIGIBILITY REPORT
        // =====================================================================
        case 'scorecard':
        case 'eligibility':
        case 'scorecard_report':
            $dbSc = null;
            if ($pdo) {
                try {
                    $stmt = $pdo->prepare("SELECT * FROM eligibility_scorecards WHERE id = ? OR scorecard_code = ? LIMIT 1");
                    $stmt->execute([$id, $id]);
                    $dbSc = $stmt->fetch(PDO::FETCH_ASSOC);
                } catch (Throwable $e) {}
            }

            if (!$dbSc) {
                throw new Exception("Eligibility scorecard not found for ID: {$id}");
            }

            $payload = [];
            if (!empty($dbSc['payload_json'])) {
                $decoded = json_decode($dbSc['payload_json'], true);
                if (is_array($decoded)) $payload = $decoded;
            }
            $schemeLabel = $dbSc['target_scheme'] ?? $dbSc['recommended_scheme'] ?? ($payload['targetScheme'] ?? 'MSME Loan / Subsidy Scheme');
            $loanAmt = (float)($dbSc['project_cost'] ?? $dbSc['loan_amount'] ?? ($payload['totalProjectCost'] ?? 0));
            $subAmt = (float)($dbSc['estimated_subsidy'] ?? ($payload['pmegpSubsidyAmount'] ?? 0));
            $dscrVal = $dbSc['dscr'] ?? ($payload['dscr'] ?? '');
            $firmLabel = $dbSc['firm_name'] ?? $dbSc['business_name'] ?? ($payload['firmName'] ?? '');

            $scorecard = [
                'score_no' => !empty($dbSc['scorecard_code']) ? $dbSc['scorecard_code'] : ('SC-' . $dbSc['id']),
                'score' => (int)($dbSc['total_score'] ?? 0),
                'scheme' => $schemeLabel,
                'subsidy' => !empty($dbSc['subsidy_rate']) ? $dbSc['subsidy_rate'] : (!empty($payload['pmegpSubsidyPercent']) ? ($payload['pmegpSubsidyPercent'] . '%') : 'As per Scheme'),
                'max_subsidy' => $subAmt > 0 ? ('Rs. ' . number_format($subAmt)) : 'N/A',
                'loan_amount' => $loanAmt > 0 ? ('Rs. ' . number_format($loanAmt)) : 'N/A',
                'dscr' => !empty($dscrVal) ? ($dscrVal . 'x') : 'N/A'
            ];

            $applicant = [
                'name' => !empty($dbSc['applicant_name']) ? $dbSc['applicant_name'] : 'Applicant',
                'business_name' => !empty($firmLabel) ? $firmLabel : (!empty($dbSc['applicant_name']) ? $dbSc['applicant_name'] : 'Business')
            ];

            $pdfBinary = $generator->generateScorecardPdf($scorecard, $applicant);
            $filename = 'Scorecard-' . $scorecard['score_no'] . '.pdf';
            break;

        default:
            throw new Exception("Unknown PDF document type: {$type}");
    }

    // Set proper headers
    header('Content-Type: application/pdf');
    header('Content-Length: ' . strlen($pdfBinary));
    header('Cache-Control: private, max-age=0, must-revalidate');
    header('Pragma: public');

    if ($mode === 'download') {
        header('Content-Disposition: attachment; filename="' . $filename . '"');
    } else {
        header('Content-Disposition: inline; filename="' . $filename . '"');
    }

    echo $pdfBinary;
    exit;

} catch (Throwable $e) {
    header('Content-Type: application/json', true, 500);
    echo json_encode([
        'status' => false,
        'message' => 'PDF Generation Error: ' . $e->getMessage()
    ]);
    exit;
}
