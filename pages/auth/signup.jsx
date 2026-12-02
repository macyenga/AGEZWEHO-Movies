import SEOHead from '../../components/SEOHead';
import AuthPortalShell from '../../components/AuthPortalShell';

export default function Signup() {
  return (
    <>
      <SEOHead
        title="Create Account"
        description="Create your Agasobanuye.rw account in seconds with a phone number or email address."
        canonical="https://agasobanuye.rw/auth/signup"
      />
      <AuthPortalShell initialMode="signup" />
    </>
  );
}
