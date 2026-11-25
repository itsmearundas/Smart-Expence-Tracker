function Header() {
  return (
    <header className="site-header">
      <a className="brand" href="/" aria-label="Pennywise home">
        <span className="brand-mark" aria-hidden="true">$</span>
        <span>Pennywise</span>
      </a>
      <nav className="main-nav" aria-label="Main navigation">
        <a href="#features">Features</a>
        <a href="#how-it-works">How it works</a>
      </nav>
      <a className="header-cta" href="#get-started">Get started <span aria-hidden="true">→</span></a>
    </header>
  );
}

export default Header;