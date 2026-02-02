// src/pages/login.jsx
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../lib/supabase";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setResetMessage("");
    setLoading(true);

    try {
      console.log('🔐 Tentative de connexion:', email);

      // 1. Connexion avec Supabase Auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password
      });

      if (error) {
        console.error('❌ Erreur connexion:', error);
        throw error;
      }

      console.log('✅ Connexion réussie:', data.user.email);

      // 2. Charger les données utilisateur PAR EMAIL (l'ID Auth peut différer de l'ID users)
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('id, role, organization_id, full_name')
        .eq('email', data.user.email)
        .single();

      if (userError) {
        console.error('❌ Erreur chargement profil:', userError);
        throw userError;
      }

      console.log('✅ Profil chargé:', userData.role, '-', userData.full_name);

      // 3. Redirection selon le rôle
      if (userData.role === 'super_admin') {
        console.log('🛡️ Super Admin détecté → /superadmin/dashboard');
        navigate('/superadmin/dashboard');
      } else if (userData.role === 'entity_admin' || userData.role === 'trainer') {
        console.log('👔 Admin/Trainer détecté → /admin');
        navigate('/admin');
      } else {
        console.log('🎓 Apprenant détecté → /apprenant/dashboard');
        navigate('/apprenant/dashboard');
      }
    } catch (err) {
      console.error('❌ Erreur login:', err);
      setError(err.message || "Email ou mot de passe incorrect.");
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError("Entre d'abord ton email pour réinitialiser le mot de passe.");
      return;
    }

    setError("");
    setResetMessage("");

    try {
      console.log('📧 Envoi email réinitialisation à:', email);
      
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        console.error('❌ Erreur envoi email:', error);
        throw error;
      }

      console.log('✅ Email de réinitialisation envoyé');
      setResetMessage(
        "Email de réinitialisation envoyé ! Vérifie ta boîte mail (et les spams)."
      );
    } catch (err) {
      console.error('❌ Erreur réinitialisation:', err);
      setError("Impossible d'envoyer l'email. Vérifie que l'adresse est correcte.");
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      }}
    >
      <div
        style={{
          background: "white",
          padding: "40px 48px",
          borderRadius: 16,
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
          width: "100%",
          maxWidth: 420,
        }}
      >
        <h1
          style={{
            fontSize: 28,
            fontWeight: 700,
            marginBottom: 8,
            textAlign: "center",
            background: "linear-gradient(135deg, #667eea, #764ba2)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          🎓 Coach Learning
        </h1>
        <p
          style={{
            textAlign: "center",
            color: "#6B7280",
            fontSize: 14,
            marginBottom: 32,
          }}
        >
          Connecte-toi pour accéder à tes formations
        </p>

        {error && (
          <div
            style={{
              padding: "12px 16px",
              background: "#FEE2E2",
              color: "#DC2626",
              borderRadius: 8,
              marginBottom: 16,
              fontSize: 14,
            }}
          >
            {error}
          </div>
        )}

        {resetMessage && (
          <div
            style={{
              padding: "12px 16px",
              background: "#D1FAE5",
              color: "#065F46",
              borderRadius: 8,
              marginBottom: 16,
              fontSize: 14,
            }}
          >
            {resetMessage}
          </div>
        )}

        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div>
            <label
              style={{
                display: "block",
                fontSize: 14,
                fontWeight: 500,
                marginBottom: 8,
                color: "#374151",
              }}
            >
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ton@email.com"
              required
              disabled={loading}
              style={{
                width: "100%",
                padding: "12px 16px",
                borderRadius: 8,
                border: "1px solid #D1D5DB",
                fontSize: 14,
                outline: "none",
                transition: "border-color 0.2s",
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: "block",
                fontSize: 14,
                fontWeight: 500,
                marginBottom: 8,
                color: "#374151",
              }}
            >
              Mot de passe
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              disabled={loading}
              style={{
                width: "100%",
                padding: "12px 16px",
                borderRadius: 8,
                border: "1px solid #D1D5DB",
                fontSize: 14,
                outline: "none",
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "12px 16px",
              background: loading 
                ? "#9CA3AF" 
                : "linear-gradient(135deg, #667eea, #764ba2)",
              color: "white",
              border: "none",
              borderRadius: 8,
              fontSize: 16,
              fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer",
              marginTop: 8,
            }}
          >
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </form>

        {/* Lien mot de passe oublié */}
        <div style={{ textAlign: "center", marginTop: 20 }}>
          <button
            type="button"
            onClick={handleForgotPassword}
            disabled={loading}
            style={{
              background: "none",
              border: "none",
              color: "#667eea",
              fontSize: 14,
              textDecoration: "underline",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.5 : 1,
            }}
          >
            Mot de passe oublié ?
          </button>
        </div>

        {/* Lien inscription */}
        <p style={{ 
          textAlign: "center", 
          marginTop: 24, 
          color: "#64748b", 
          fontSize: 14 
        }}>
          Pas encore de compte ?{' '}
          <Link 
            to="/register" 
            style={{ 
              color: "#667eea", 
              fontWeight: 600, 
              textDecoration: "none" 
            }}
          >
            Créer mon espace
          </Link>
        </p>
      </div>
    </div>
  );
}
