import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/db.js';

const port = process.env.PORT || 5000;

await connectDatabase(process.env.MONGODB_URI);

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
