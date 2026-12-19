<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Recuperación de Contraseña - Odonto Cool Pro</title>
    <style>
        body {
            margin: 0;
            padding: 0;
            background-color: #f1f5f9;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #1e293b;
            -webkit-font-smoothing: antialiased;
        }
        .container {
            max-width: 600px;
            margin: 30px auto;
            background: #ffffff;
            border-radius: 8px;
            overflow: hidden;
            border: 1px solid #e2e8f0;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
        }
        .header {
            background: linear-gradient(135deg, #0840A8 0%, #0077D4 100%);
            padding: 32px 24px;
            text-align: center;
            color: #ffffff;
        }
        .header h1 {
            margin: 0;
            font-size: 22px;
            font-weight: 800;
            letter-spacing: 0.5px;
            text-transform: uppercase;
        }
        .header p {
            margin: 6px 0 0 0;
            font-size: 13px;
            opacity: 0.9;
        }
        .content {
            padding: 32px 28px;
        }
        .greeting {
            font-size: 16px;
            font-weight: 600;
            color: #0f172a;
            margin-bottom: 12px;
        }
        .text {
            font-size: 14px;
            line-height: 1.6;
            color: #475569;
            margin: 0 0 20px 0;
        }
        .code-card {
            background-color: #f8fafc;
            border: 1px solid #cbd5e1;
            border-left: 4px solid #0077D4;
            border-radius: 6px;
            padding: 22px 20px;
            margin: 24px 0;
            text-align: center;
        }
        .code-label {
            font-size: 12px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #0077D4;
            margin-bottom: 10px;
        }
        .code-value {
            font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace;
            font-size: 32px;
            font-weight: 800;
            letter-spacing: 8px;
            color: #0840A8;
            background: #e2e8f0;
            padding: 10px 20px;
            border-radius: 6px;
            display: inline-block;
        }
        .security-notice {
            background-color: #fffbeb;
            border: 1px solid #fef3c7;
            border-left: 4px solid #f59e0b;
            border-radius: 6px;
            padding: 14px 16px;
            font-size: 13px;
            line-height: 1.5;
            color: #92400e;
            margin-top: 20px;
        }
        .footer {
            background-color: #f8fafc;
            padding: 18px 24px;
            text-align: center;
            font-size: 12px;
            color: #64748b;
            border-top: 1px solid #e2e8f0;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Odonto Cool Pro</h1>
            <p>Recuperación de Acceso</p>
        </div>
        <div class="content">
            <div class="greeting">Hola, {{ $user->codigo_usuario ?? $user->email }}</div>
            <p class="text">
                Recibimos una solicitud para restablecer la contraseña de tu cuenta en <strong>Odonto Cool Pro</strong>.
                Ingresa el siguiente código de verificación en la pantalla de recuperación para continuar:
            </p>

            <div class="code-card">
                <div class="code-label">Código de Verificación</div>
                <div class="code-value">{{ $code }}</div>
            </div>

            <p class="text">
                Este código es válido por <strong>{{ $expiresInMinutes }} minutos</strong>.
            </p>

            <div class="security-notice">
                <strong>Aviso de seguridad:</strong> Si no solicitaste el restablecimiento de tu contraseña, puedes ignorar este correo. Tu contraseña actual seguirá intacta.
            </div>
        </div>
        <div class="footer">
            © {{ date('Y') }} Odonto Cool Pro · Sistema de Gestión Clínica
        </div>
    </div>
</body>
</html>
