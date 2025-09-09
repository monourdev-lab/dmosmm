// This script can be run in the browser console to set the admin token
// Navigate to http://localhost:3001/sys-adm-x7k9m2p3q8z5/supported-sites
// Then run this in the browser console:

const adminToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWZjN2c3dDIwMDAzbTE3ZnR3NjgydGFvIiwiaWF0IjoxNzU3NDA2NDY1LCJleHAiOjE3NTc0OTI4NjV9.nqFQW16G8qFy2UFvev18rLRoXAzbqHbNqXjCJF7iDz4';

localStorage.setItem('adminToken', adminToken);
console.log('Admin token set! Now refresh the page.');

// Or you can navigate to the login page and use these credentials:
// Email: nour@dmosmm.com  
// Password: Nour@010
