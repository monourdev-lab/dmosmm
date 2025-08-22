# Admin Login Fix - "البريد غير صحيح" Issue

## Problem Identified
The admin login page at `/admin/login` was showing "البريد غير صحيح" (Invalid email) error.

## Root Cause
The admin login page was calling the **wrong endpoint**:
- ❌ **Was calling**: `/api/auth/login` (regular user login)
- ✅ **Should call**: `/api/admin/login` (dedicated admin login)

## Issues with Wrong Endpoint
1. **Different validation**: Regular login endpoint has different validation rules
2. **Different response structure**: Regular login returns `token` directly, admin login returns `data.token`
3. **Role verification mismatch**: Was trying to verify admin role using regular user endpoint

## Fix Applied
Updated `/src/app/admin/login/page.tsx`:

### Before:
```typescript
const response = await fetch('/api/auth/login', {
  // ...
});
// Store JWT token
localStorage.setItem('adminToken', data.token);
// Additional role verification steps...
```

### After:
```typescript
const response = await fetch('/api/admin/login', {
  // ...
});  
// Store JWT token from admin login response
localStorage.setItem('adminToken', data.data.token);
// Direct redirect - admin endpoint already verifies role
router.push('/admin/dashboard');
```

## Testing Results
✅ **Admin login endpoint working**: `/api/admin/login`
✅ **Correct admin credentials**: `admin@dmosmm.com / admin123`
✅ **Proper error handling**: Wrong credentials return appropriate errors
✅ **Token structure**: Returns token at `data.token` path
✅ **Role verification**: Admin endpoint already validates ADMIN/SUPER_ADMIN roles

## Admin Login Flow (Fixed)
1. User enters credentials on `/admin/login`
2. Frontend calls `/api/admin/login` 
3. Backend validates email/password + admin role + account status
4. Returns JWT token in `data.token`
5. Frontend stores token as `adminToken` in localStorage
6. Redirect to `/admin/dashboard`
7. Dashboard uses JWT token for admin API calls

## Credentials for Testing
- **Email**: `admin@dmosmm.com`
- **Password**: `admin123` 
- **Role**: `SUPER_ADMIN`
- **Status**: `ACTIVE`

The admin login should now work correctly without the "البريد غير صحيح" error.
