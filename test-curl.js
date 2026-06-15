const http = require('http');

const data = JSON.stringify({ email: 'decoprasetya@email.com', password: 'password123' }); // guess password
// actually better to just query Prisma again. Wait, I'll bypass and just write an express script to test the route behavior directly.
