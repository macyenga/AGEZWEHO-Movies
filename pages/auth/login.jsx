import SEOHead from '../../components/SEOHead';
import AuthPortalShell from '../../components/AuthPortalShell';

export default function Login() {
  return (
    <>
      <SEOHead
        title="Sign In"
        description="Sign in to Agasobanuye.rw using your Rwanda or international phone number or email address."
        canonical="https://agasobanuye.rw/auth/login"
      />
      <AuthPortalShell initialMode="login" />
    </>
  );
}
