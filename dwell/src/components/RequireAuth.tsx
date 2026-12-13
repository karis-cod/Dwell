import type {ReactNode} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {useAuth} from './session';
import type {Role} from './session';

// Shows a page only to signed-in people (and only to the right role when one is given).
// The database enforces the same rules; this just gives a friendly screen instead of an error.
export default function RequireAuth({children, role}: {children: ReactNode; role?: Role}) {
  const {user, ready} = useAuth();
  const {pathname, search} = useLocation();
  if (!ready) return <div className="skeleton h-64" />;
  if (!user) {
    return (
      <div className="card mx-auto max-w-md py-12 text-center">
        <h2>Sign in to continue</h2>
        <p className="mb-6 text-soft">You need a Dwell account to see this page.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to={`/auth?next=${encodeURIComponent(pathname + search)}`} className="btn-accent">Sign up</Link>
          <Link to={`/auth?mode=login&next=${encodeURIComponent(pathname + search)}`} className="btn-line">Log in</Link>
        </div>
      </div>
    );
  }
  if (role && user.role !== role) {
    return <div className="card mx-auto max-w-md py-12 text-center"><h2>This page is for {role === 'admin' ? 'the Dwell team' : `${role}s`}</h2><p className="mb-6 text-soft">Your account cannot open it.</p><Link to="/explore" className="btn">Browse places</Link></div>;
  }
  return <>{children}</>;
}
