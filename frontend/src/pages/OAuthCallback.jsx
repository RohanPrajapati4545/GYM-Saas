import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setCredentials } from '../store/slices/authSlice';
import api from '../services/api';
import gymOwnerApi from '../services/gymOwnerApi';
import Swal from 'sweetalert2';
import { Loader2 } from 'lucide-react';

const OAuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    const handleCallback = async () => {
      const token = searchParams.get('token');
      const error = searchParams.get('error');
      const provider = searchParams.get('provider') || 'OAuth';

      if (error) {
        if (error === 'oauth_not_configured') {
          await Swal.fire({
            title: `${provider} OAuth Not Configured`,
            html: `<p style="font-size:0.9rem;color:#cbd5e1;">Please add <code>${provider.toUpperCase()}_CLIENT_ID</code> and <code>${provider.toUpperCase()}_CLIENT_SECRET</code> in <code>services/auth-service/.env</code> (or in Render Environment Variables for production) to enable ${provider} Sign-In.</p>`,
            icon: 'info',
            confirmButtonColor: '#ff2a2a',
            background: '#000000',
            color: '#ffffff',
          });
        } else {
          await Swal.fire({
            title: `${provider} Sign-In Failed`,
            text: decodeURIComponent(error),
            icon: 'error',
            confirmButtonColor: '#ff2a2a',
            background: '#10141d',
            color: '#ffffff',
          });
        }
        navigate('/', { replace: true });
        return;
      }

      if (!token) {
        navigate('/', { replace: true });
        return;
      }

      try {
        localStorage.removeItem('isFirstTimeRegistration');
        localStorage.setItem('token', token);

        const meResponse = await api.get('/api/auth/me');
        const user = meResponse.data;

        dispatch(setCredentials({ user, token }));

        if (user?.role === 'BRANCH_MANAGER') {
          navigate('/manager/workspace', { replace: true });
          return;
        }

        if (!localStorage.getItem('gymSelectedPlan')) {
          localStorage.setItem(
            'gymSelectedPlan',
            JSON.stringify({
              planName: 'Starter Plan',
              maxBranches: 1,
              maxMembers: 500,
              billingCycle: 'MONTHLY',
              price: 0,
              activatedAt: new Date().toISOString(),
            })
          );
        }

        gymOwnerApi
          .get('/api/owner/gym/profile')
          .then((gymRes) => {
            if (gymRes.data?.data?.planName) {
              const p = gymRes.data.data;
              localStorage.setItem(
                'gymSelectedPlan',
                JSON.stringify({
                  planName: p.planName,
                  maxBranches: p.maxBranches || 1,
                  maxMembers: p.maxMembers || 500,
                  billingCycle: p.billingCycle || 'MONTHLY',
                  price: p.planPrice || 0,
                  activatedAt: p.planStartDate || p.createdAt || new Date().toISOString(),
                })
              );
            }
          })
          .catch(() => {});

        navigate('/workspace', { replace: true });
      } catch (err) {
        console.error('OAuth callback processing error:', err);
        localStorage.removeItem('token');
        navigate('/', { replace: true });
      }
    };

    handleCallback();
  }, [searchParams, navigate, dispatch]);

  return (
    <div
      className="min-vh-100 d-flex flex-column align-items-center justify-content-center"
      style={{ backgroundColor: '#090c10', color: '#ffffff' }}
    >
      <Loader2 className="animate-spin text-danger mb-3" size={40} />
      <h5 className="fw-bold mb-1">Completing OAuth Authentication...</h5>
      <p className="text-muted small">Setting up your Gym SaaS workspace</p>
    </div>
  );
};

export default OAuthCallback;
