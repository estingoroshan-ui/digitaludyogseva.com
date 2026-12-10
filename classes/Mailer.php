<?php
// Enterprise SMTP & Transactional Email Service (Digital Udyog Seva)
if (file_exists(__DIR__ . '/../config/app.php')) {
    @require_once __DIR__ . '/../config/app.php';
}

class Mailer {
    const DEFAULT_FROM_EMAIL = 'info@digitaludyogseva.com';
    const DEFAULT_FROM_NAME  = 'Digital Udyog Seva';
    public static $lastError = '';

    public static function ensure_smtp_table() {
        global $pdo;
        if (!$pdo) return;
        try {
            $pdo->exec("
                CREATE TABLE IF NOT EXISTS smtp_settings (
                    id INT PRIMARY KEY,
                    host VARCHAR(255) NOT NULL DEFAULT 'smtp.hostinger.com',
                    port INT NOT NULL DEFAULT 465,
                    encryption VARCHAR(20) NOT NULL DEFAULT 'ssl',
                    username VARCHAR(255) NOT NULL DEFAULT 'info@digitaludyogseva.com',
                    password VARCHAR(255) NOT NULL DEFAULT '',
                    from_email VARCHAR(255) NOT NULL DEFAULT 'info@digitaludyogseva.com',
                    from_name VARCHAR(255) NOT NULL DEFAULT 'Digital Udyog Seva',
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            ");
        } catch (Throwable $e) {}
    }

    public static function get_config() {
        global $pdo;
        if ($pdo) {
            self::ensure_smtp_table();
            try {
                $row = $pdo->query("SELECT * FROM smtp_settings WHERE id = 1 LIMIT 1")->fetch(PDO::FETCH_ASSOC);
                if ($row && !empty($row['password'])) {
                    return $row;
                }
            } catch (Throwable $e) {}
        }

        $get = function($k, $def) {
            return function_exists('get_setting') ? get_setting($k, $def) : $def;
        };
        return [
            'host'       => getenv('SMTP_HOST') ?: $get('smtp_host', 'smtp.hostinger.com'),
            'port'       => (int)(getenv('SMTP_PORT') ?: $get('smtp_port', 465)),
            'encryption' => getenv('SMTP_ENC') ?: $get('smtp_encryption', 'ssl'),
            'username'   => getenv('SMTP_USER') ?: $get('smtp_username', self::DEFAULT_FROM_EMAIL),
            'password'   => getenv('SMTP_PASS') ?: $get('smtp_password', ''),
            'from_email' => self::DEFAULT_FROM_EMAIL,
            'from_name'  => $get('smtp_from_name', self::DEFAULT_FROM_NAME)
        ];
    }

    public static function wrap_html($title, $contentHtml) {
        return "
        <div style='font-family: Arial, Helvetica, sans-serif; max-width: 620px; margin: 0 auto; background: #F4F8FC; padding: 24px;'>
          <div style='background: #002970; color: #FFFFFF; padding: 20px 24px; border-radius: 12px 12px 0 0;'>
            <div style='font-size: 18px; font-weight: 800; letter-spacing: 0.4px;'>DIGITAL UDYOG SEVA</div>
            <div style='font-size: 12px; color: #7DD3FC; margin-top: 2px;'>" . htmlspecialchars($title) . "</div>
          </div>
          <div style='background: #FFFFFF; padding: 24px; border: 1px solid #E2E8F0; border-top: none; border-radius: 0 0 12px 12px; color: #0F172A; font-size: 14px; line-height: 1.6;'>
            {$contentHtml}
            <hr style='border: none; border-top: 1px solid #E2E8F0; margin: 22px 0 14px;' />
            <div style='font-size: 12px; color: #64748B;'>
              Need help? Reply directly to <a href='mailto:info@digitaludyogseva.com' style='color:#008BCB;'>info@digitaludyogseva.com</a>.<br/>
              Managed by <a href='https://digitalvyaparseva.com' target='_blank' rel='noopener noreferrer' style='color:#002970; font-weight:600;'>Digital Vyapar Seva</a>
            </div>
          </div>
        </div>";
    }

    private static function smtp_read($sock) {
        $resp = '';
        while ($line = fgets($sock, 515)) {
            $resp .= $line;
            if (strlen($line) < 4 || substr($line, 3, 1) === ' ') {
                break;
            }
        }
        return $resp;
    }

    private static function smtp_cmd($sock, $cmd, $expectedCode) {
        if ($cmd !== null) {
            fwrite($sock, $cmd . "\r\n");
        }
        $resp = self::smtp_read($sock);
        $code = (int)substr(trim($resp), 0, 3);
        if ($code !== $expectedCode) {
            self::$lastError = "SMTP Error ({$code}): " . trim($resp);
            return false;
        }
        return true;
    }

    public static function send_via_smtp($cfg, $to_email, $subject, $body_html) {
        self::$lastError = '';
        $host = $cfg['host'] ?: 'smtp.hostinger.com';
        $port = (int)($cfg['port'] ?: 465);
        $enc  = strtolower($cfg['encryption'] ?: 'ssl');
        $user = $cfg['username'] ?: self::DEFAULT_FROM_EMAIL;
        $pass = $cfg['password'] ?: '';
        $fromEmail = $cfg['from_email'] ?: self::DEFAULT_FROM_EMAIL;
        $fromName  = $cfg['from_name'] ?: self::DEFAULT_FROM_NAME;

        if (empty($pass)) {
            self::$lastError = 'SMTP password not configured.';
            return false;
        }

        $remote = ($enc === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
        $errno = 0; $errstr = '';
        $sock = @stream_socket_client($remote, $errno, $errstr, 15);
        if (!$sock) {
            self::$lastError = "Connection failed: {$errstr} ({$errno})";
            return false;
        }
        stream_set_timeout($sock, 15);

        if (!self::smtp_cmd($sock, null, 220)) { fclose($sock); return false; }
        if (!self::smtp_cmd($sock, "EHLO digitaludyogseva.com", 250)) { fclose($sock); return false; }

        if ($enc === 'tls') {
            if (!self::smtp_cmd($sock, "STARTTLS", 220)) { fclose($sock); return false; }
            if (!@stream_socket_enable_crypto($sock, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                self::$lastError = 'STARTTLS negotiation failed.';
                fclose($sock);
                return false;
            }
            if (!self::smtp_cmd($sock, "EHLO digitaludyogseva.com", 250)) { fclose($sock); return false; }
        }

        if (!self::smtp_cmd($sock, "AUTH LOGIN", 334)) { fclose($sock); return false; }
        if (!self::smtp_cmd($sock, base64_encode($user), 334)) { fclose($sock); return false; }
        if (!self::smtp_cmd($sock, base64_encode($pass), 235)) { fclose($sock); return false; }

        if (!self::smtp_cmd($sock, "MAIL FROM:<{$fromEmail}>", 250)) { fclose($sock); return false; }
        if (!self::smtp_cmd($sock, "RCPT TO:<{$to_email}>", 250)) { fclose($sock); return false; }
        if (!self::smtp_cmd($sock, "DATA", 354)) { fclose($sock); return false; }

        $encodedSub = '=?UTF-8?B?' . base64_encode($subject) . '?=';
        $msg  = "Date: " . date('r') . "\r\n";
        $msg .= "From: {$fromName} <{$fromEmail}>\r\n";
        $msg .= "To: <{$to_email}>\r\n";
        $msg .= "Reply-To: {$fromEmail}\r\n";
        $msg .= "Subject: {$encodedSub}\r\n";
        $msg .= "MIME-Version: 1.0\r\n";
        $msg .= "Content-Type: text/html; charset=UTF-8\r\n";
        $msg .= "Content-Transfer-Encoding: base64\r\n\r\n";
        $msg .= chunk_split(base64_encode($body_html)) . "\r\n.";

        if (!self::smtp_cmd($sock, $msg, 250)) { fclose($sock); return false; }
        self::smtp_cmd($sock, "QUIT", 221);
        fclose($sock);
        return true;
    }

    public static function send($to_email, $subject, $body_html, $event_type = 'general') {
        $to_email = trim((string)$to_email);
        if (empty($to_email) || !filter_var($to_email, FILTER_VALIDATE_EMAIL)) {
            self::$lastError = 'Invalid recipient email.';
            return false;
        }

        $config = self::get_config();
        $fromEmail = $config['from_email'] ?: self::DEFAULT_FROM_EMAIL;
        $fromName  = $config['from_name'] ?: self::DEFAULT_FROM_NAME;

        $success = false;
        if (!empty($config['password'])) {
            $success = self::send_via_smtp($config, $to_email, $subject, $body_html);
        } else {
            $headers  = "MIME-Version: 1.0\r\n";
            $headers .= "Content-type:text/html;charset=UTF-8\r\n";
            $headers .= "From: {$fromName} <{$fromEmail}>\r\n";
            $headers .= "Reply-To: {$fromEmail}\r\n";
            $headers .= "X-Mailer: PHP/" . phpversion();
            $success = @mail($to_email, $subject, $body_html, $headers);
        }

        // Persist email dispatch audit log in MySQL
        try {
            global $pdo;
            if ($pdo) {
                $pdo->exec("
                    CREATE TABLE IF NOT EXISTS email_logs (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        to_email VARCHAR(255) NOT NULL,
                        from_email VARCHAR(255) NOT NULL,
                        subject VARCHAR(255) NOT NULL,
                        event_type VARCHAR(60) NOT NULL DEFAULT 'general',
                        status VARCHAR(30) NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                ");
                $stmt = $pdo->prepare("
                    INSERT INTO email_logs (to_email, from_email, subject, event_type, status)
                    VALUES (?, ?, ?, ?, ?)
                ");
                $stmt->execute([$to_email, $fromEmail, $subject, $event_type, $success ? 'sent' : 'failed']);
            }
        } catch (Throwable $e) {}

        return $success;
    }

    public static function send_forgot_password($to_email, $name, $resetToken, $portal = 'customer') {
        $safeName = htmlspecialchars($name ?: 'User');
        $resetUrl = "https://digitaludyogseva.com/login?reset_token=" . urlencode($resetToken) . "&portal=" . urlencode($portal);
        $subject = "Password Reset Request - Digital Udyog Seva";
        $html = self::wrap_html("Password Reset Verification", "
            <p>Namaste <strong>{$safeName}</strong>,</p>
            <p>We received a request to reset your Digital Udyog Seva ({$portal}) account password.</p>
            <p>Use the reset token below or click the button (valid for 1 hour):</p>
            <div style='background:#F8FAFC; border:1px dashed #00BAF2; padding:12px 16px; border-radius:8px; font-family:monospace; font-size:14px; font-weight:700; color:#002970; margin:12px 0;'>
              {$resetToken}
            </div>
            <p style='margin:18px 0;'>
              <a href='{$resetUrl}' style='display:inline-block; background:#002970; color:#FFFFFF; padding:11px 22px; border-radius:8px; text-decoration:none; font-weight:700;'>Reset Password Now</a>
            </p>
            <p style='font-size:12px; color:#64748B;'>If you did not request this, you can safely ignore this email.</p>
        ");
        return self::send($to_email, $subject, $html, 'forgot_password');
    }

    public static function send_invoice_notification($to_email, $customerName, $invoiceNo, $serviceName, $totalAmount, $paymentUrl = '') {
        $safeName = htmlspecialchars($customerName ?: 'Valued Client');
        $amtFmt = number_format((float)$totalAmount, 2);
        $subject = "Invoice {$invoiceNo} from Digital Udyog Seva (₹{$amtFmt})";
        $payBtn = !empty($paymentUrl)
            ? "<p style='margin:18px 0;'><a href='" . htmlspecialchars($paymentUrl) . "' style='display:inline-block; background:#5F259F; color:#FFFFFF; padding:12px 24px; border-radius:8px; text-decoration:none; font-weight:700;'>Pay ₹{$amtFmt} via PhonePe</a></p>"
            : '';
        $html = self::wrap_html("New Tax Invoice Issued", "
            <p>Namaste <strong>{$safeName}</strong>,</p>
            <p>A new invoice has been generated for your consultancy / compliance service:</p>
            <table style='width:100%; border-collapse:collapse; margin:12px 0; font-size:13px;'>
              <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Invoice No</td><td style='padding:8px; border:1px solid #E2E8F0;'>{$invoiceNo}</td></tr>
              <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Service</td><td style='padding:8px; border:1px solid #E2E8F0;'>" . htmlspecialchars($serviceName) . "</td></tr>
              <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Total Payable</td><td style='padding:8px; border:1px solid #E2E8F0; font-weight:800; color:#002970;'>₹{$amtFmt}</td></tr>
            </table>
            {$payBtn}
        ");
        return self::send($to_email, $subject, $html, 'invoice');
    }

    public static function send_payment_receipt($to_email, $customerName, $receiptNo, $amount, $mode = 'UPI', $invoiceNo = '') {
        $safeName = htmlspecialchars($customerName ?: 'Valued Client');
        $amtFmt = number_format((float)$amount, 2);
        $subject = "Payment Receipt {$receiptNo} - ₹{$amtFmt} Received";
        $html = self::wrap_html("Payment Confirmation Receipt", "
            <p>Namaste <strong>{$safeName}</strong>,</p>
            <p>Thank you! Your payment has been verified and recorded successfully.</p>
            <table style='width:100%; border-collapse:collapse; margin:12px 0; font-size:13px;'>
              <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Receipt No</td><td style='padding:8px; border:1px solid #E2E8F0;'>{$receiptNo}</td></tr>
              <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Amount Paid</td><td style='padding:8px; border:1px solid #E2E8F0; font-weight:800; color:#16A34A;'>₹{$amtFmt}</td></tr>
              <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Payment Mode</td><td style='padding:8px; border:1px solid #E2E8F0;'>" . htmlspecialchars($mode) . "</td></tr>
              " . (!empty($invoiceNo) ? "<tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Linked Invoice</td><td style='padding:8px; border:1px solid #E2E8F0;'>{$invoiceNo}</td></tr>" : "") . "
            </table>
        ");
        return self::send($to_email, $subject, $html, 'payment');
    }

    public static function send_proposal_notification($to_email, $clientName, $serviceName, $amount, $notes = '') {
        $safeName = htmlspecialchars($clientName ?: 'Valued Client');
        $amtFmt = number_format((float)$amount, 2);
        $subject = "Project Proposal & Fee Estimate - Digital Udyog Seva";
        $html = self::wrap_html("Consultancy Proposal & Estimate", "
            <p>Namaste <strong>{$safeName}</strong>,</p>
            <p>Please find your customized consultancy proposal details below:</p>
            <table style='width:100%; border-collapse:collapse; margin:12px 0; font-size:13px;'>
              <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Proposed Service</td><td style='padding:8px; border:1px solid #E2E8F0;'>" . htmlspecialchars($serviceName) . "</td></tr>
              <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Estimated Fee</td><td style='padding:8px; border:1px solid #E2E8F0; font-weight:800; color:#002970;'>₹{$amtFmt}</td></tr>
            </table>
            " . (!empty($notes) ? "<p><strong>Notes:</strong> " . nl2br(htmlspecialchars($notes)) . "</p>" : "") . "
            <p>To proceed, reply to this email or log in to your Client Portal at <a href='https://digitaludyogseva.com/portal/customer'>digitaludyogseva.com</a>.</p>
        ");
        return self::send($to_email, $subject, $html, 'proposal');
    }

    public static function send_project_stage_notification($to_email, $customerName, $caseCode, $projectName, $newStage, $progress = 0) {
        $safeName = htmlspecialchars($customerName ?: 'Valued Client');
        $subject = "Project Update ({$caseCode}): Moved to {$newStage}";
        $html = self::wrap_html("Project Progress Notification", "
            <p>Namaste <strong>{$safeName}</strong>,</p>
            <p>Your application / project has moved to a new stage:</p>
            <table style='width:100%; border-collapse:collapse; margin:12px 0; font-size:13px;'>
              <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Case Code</td><td style='padding:8px; border:1px solid #E2E8F0;'>{$caseCode}</td></tr>
              <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Project</td><td style='padding:8px; border:1px solid #E2E8F0;'>" . htmlspecialchars($projectName) . "</td></tr>
              <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Current Stage</td><td style='padding:8px; border:1px solid #E2E8F0; font-weight:800; color:#008BCB;'>" . htmlspecialchars($newStage) . " ({$progress}%)</td></tr>
            </table>
            <p>Track live status anytime in your Client Portal: <a href='https://digitaludyogseva.com/portal/customer'>digitaludyogseva.com/portal/customer</a></p>
        ");
        return self::send($to_email, $subject, $html, 'project_stage');
    }

    public static function send_test_email($target_email) {
        $subject = "Digital Udyog Seva CRM - Email System Active (info@digitaludyogseva.com)";
        $body = self::wrap_html("SMTP / Mail Verification", "
            <h2 style='color: #002970; margin-top: 0;'>Email Notification System Active!</h2>
            <p>This test email was delivered via authenticated Hostinger SMTP from <strong>info@digitaludyogseva.com</strong>.</p>
            <p>All CRM notifications (Forgot Password, Invoices, Payments, Proposals, and Project Stage Updates) are now live.</p>
        ");
        return self::send($target_email, $subject, $body, 'test');
    }
}
