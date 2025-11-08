export const metadata = {
  title: 'Expenses',
  description: 'Minimal expense tracker'
};

import './globals.css';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <header className="header">
            <h1>Expenses</h1>
          </header>
          <main>{children}</main>
          <footer className="footer">
            <span>Personal Expense Dashboard</span>
          </footer>
        </div>
      </body>
    </html>
  );
}
