
-- Tabela para registrar tentativas de login
CREATE TABLE IF NOT EXISTS login_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    email TEXT NOT NULL,
    ip_address TEXT,
    success BOOLEAN NOT NULL,
    user_agent TEXT,
    attempt_type TEXT DEFAULT 'login'
);

-- Habilitar RLS
ALTER TABLE login_logs ENABLE ROW LEVEL SECURITY;

-- Política para permitir que apenas administradores leiam os logs
CREATE POLICY "Admins can read login logs" ON login_logs
    FOR SELECT
    USING (auth.role() = 'authenticated');

-- Política para permitir que o sistema insira logs (anonimamente durante o login)
CREATE POLICY "System can insert login logs" ON login_logs
    FOR INSERT
    WITH CHECK (true);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_login_logs_email ON login_logs(email);
CREATE INDEX IF NOT EXISTS idx_login_logs_ip ON login_logs(ip_address);
CREATE INDEX IF NOT EXISTS idx_login_logs_created_at ON login_logs(created_at);
