import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Scale, BookOpen, Shield, PenTool, Brain, MessageCircle, FileText, Lock, CheckCircle, Menu, X } from 'lucide-react';
import { motion } from 'framer-motion';
import './LandingPage.css';
import CyberpunkBackground from '../components/CyberpunkBackground';
import SEO from '../components/SEO';

export function LandingPage() {
    const navigate = useNavigate();
    const textAreaRef = useRef<HTMLTextAreaElement>(null);
    const aiResponseRef = useRef<HTMLDivElement>(null);
    const scaleContainerRef = useRef<HTMLDivElement>(null);
    const observerRef = useRef<IntersectionObserver | null>(null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' && window.innerWidth < 992);

    useEffect(() => {
        // Smooth scrolling for navigation links
        const handleSmoothScroll = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'A' && target.getAttribute('href')?.startsWith('#')) {
                e.preventDefault();
                const id = target.getAttribute('href');
                if (id) {
                    const element = document.querySelector(id);
                    if (element) {
                        element.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start'
                        });
                    }
                }
            }
        };

        document.addEventListener('click', handleSmoothScroll);

        // Intersection Observer for fade-in animations
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -100px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    (entry.target as HTMLElement).style.opacity = '1';
                    (entry.target as HTMLElement).style.transform = 'translateY(0)';
                }
            });
        }, observerOptions);
        observerRef.current = observer;

        // Observe feature cards and steps
        const cards = document.querySelectorAll('.feature-card, .step');
        cards.forEach((card, index) => {
            const el = card as HTMLElement;
            el.style.opacity = '0';
            el.style.transform = 'translateY(30px)';
            el.style.transition = `all 0.6s ease ${index * 0.1}s`;
            observer.observe(el);
        });

        // Floating scale animation variation on scroll
        let lastScrollTop = 0;
        const handleScroll = () => {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            if (scaleContainerRef.current) {
                const rotation = (scrollTop - lastScrollTop) * 0.1;
                scaleContainerRef.current.style.transform = `rotate(${rotation}deg)`;
            }
            lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
        };
        window.addEventListener('scroll', handleScroll, { passive: true });

        // Listen for resize to toggle mobile state
        const handleResize = () => {
            setIsMobile(window.innerWidth < 992);
            if (window.innerWidth >= 992) setMobileMenuOpen(false);
        };
        window.addEventListener('resize', handleResize);

        return () => {
            document.removeEventListener('click', handleSmoothScroll);
            window.removeEventListener('scroll', handleScroll);
            window.removeEventListener('resize', handleResize);
            observer.disconnect();
        };
    }, []);

    // Interactive demo logic
    const handleDemoInput = () => {
        if (aiResponseRef.current) {
            aiResponseRef.current.style.opacity = '0.5';
            setTimeout(() => {
                if (aiResponseRef.current) aiResponseRef.current.style.opacity = '1';
            }, 300);
        }
    };

    return (
        <div className="font-work-sans">
            <SEO
                title="AI Legal Assistant for Indian Law"
                description="LegalNexus AI is an advanced AI legal assistant for Indian advocates, offering case law research, drafting, and case management."
                keywords={['Indian Law', 'AI Legal Assistant', 'Legal Research', 'Drafting', 'Case Management', 'IPC', 'CrPC']}
            />
            {/* Navigation */}
            <nav className="landing-nav">
                <div className="container">
                    <div className="logo" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <img src="/logo-icon.png" alt="Logo" style={{ width: '40px', height: '40px', borderRadius: '10px', objectFit: 'cover' }} />
                        Legal Nexus AI
                    </div>
                    <button
                        className="mobile-menu-toggle"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        aria-label="Toggle navigation menu"
                    >
                        {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                    <ul className={`nav-links${mobileMenuOpen ? ' open' : ''}`}>
                        <li><a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a></li>
                        <li><a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How It Works</a></li>
                        <li><a href="/pricing" onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); navigate('/pricing'); }}>Pricing</a></li>
                        <li><a href="#trust" onClick={() => setMobileMenuOpen(false)}>Trust & Security</a></li>
                        <li><a href="#demo" onClick={() => setMobileMenuOpen(false)}>Demo</a></li>
                        <li>
                            <button
                                className="nav-cta border-none cursor-pointer"
                                onClick={() => { setMobileMenuOpen(false); navigate('/login'); }}
                            >
                                Register
                            </button>
                        </li>
                    </ul>
                </div>
            </nav>

            <main>
                {/* Hero Section */}
                <section className="hero">
                    <CyberpunkBackground nodeCount={isMobile ? 20 : 60} />
                    <div className="cyberpunk-grid"></div>
                    <div className="container hero-container">
                        <div className="hero-content">
                            <h1>Legal<br />Intelligence</h1>
                            <p style={{ textTransform: 'uppercase', letterSpacing: '3px' }}>AI-Powered Legal Research</p>
                            <div className="cta-group" style={{ marginTop: '2rem' }}>
                                <button className="btn-primary" onClick={() => navigate('/login')} style={{
                                    background: 'transparent',
                                    border: '1px solid rgba(255,255,255,0.3)',
                                    color: '#fff',
                                    padding: '0.8rem 2rem',
                                    borderRadius: '30px',
                                    fontSize: '0.9rem',
                                    letterSpacing: '1px',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s ease'
                                }}>Get Started</button>
                            </div>
                        </div>

                        {/* Hero Statue Image */}
                        <motion.div
                            initial={{ x: 120, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            transition={{ duration: 1.2, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.3 }}
                            style={{
                                zIndex: 5
                            }}
                            className="hero-image-wrapper"
                        >
                            <motion.img
                                src="/statue.png"
                                alt="Lady Justice"
                                loading="lazy"
                                animate={{ y: [0, -12, 0] }}
                                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                                className="hero-statue"
                            />
                        </motion.div>
                    </div>

                    {/* Service Categories Bar */}
                    <div className="service-bar">
                        <div className="service-grid">
                            <div style={{ textAlign: 'center' }}>
                                <span style={{
                                    color: 'rgba(255,255,255,0.9)',
                                    fontSize: '0.85rem',
                                    textTransform: 'uppercase',
                                    letterSpacing: '2px',
                                    fontWeight: '500'
                                }}>Case Management</span>
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                <span style={{
                                    color: 'rgba(255,255,255,0.9)',
                                    fontSize: '0.85rem',
                                    textTransform: 'uppercase',
                                    letterSpacing: '2px',
                                    fontWeight: '500'
                                }}>AI Legal Research</span>
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                <span style={{
                                    color: 'rgba(255,255,255,0.9)',
                                    fontSize: '0.85rem',
                                    textTransform: 'uppercase',
                                    letterSpacing: '2px',
                                    fontWeight: '500'
                                }}>Document Analysis</span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Features Section */}
                <section className="features" id="features">
                    <div className="container">
                        <div className="section-header">
                            <h2>Intelligent Legal Tools</h2>
                            <p>Everything you need to practice law with precision and speed</p>
                        </div>
                        <div className="features-grid">
                            <div className="feature-card">
                                <div className="feature-icon"><Search size={32} strokeWidth={1.5} /></div>
                                <h3>AI Legal Research</h3>
                                <p>Instant access to case law, statutes, and legal commentaries. Natural language queries deliver precise, contextualized results in seconds.</p>
                            </div>
                            <div className="feature-card">
                                <div className="feature-icon"><Scale size={32} strokeWidth={1.5} /></div>
                                <h3>IPC / CrPC Analysis</h3>
                                <p>Deep insights into criminal law provisions with cross-referenced case precedents and practical applications for every section.</p>
                            </div>
                            <div className="feature-card">
                                <div className="feature-icon"><BookOpen size={32} strokeWidth={1.5} /></div>
                                <h3>Case Law Intelligence</h3>
                                <p>AI-powered analysis of judgments, identifying ratios, obiter dicta, and distinguishing features across thousands of cases.</p>
                            </div>
                            <div className="feature-card">
                                <div className="feature-icon"><Shield size={32} strokeWidth={1.5} /></div>
                                <h3>Bail & Risk Insights</h3>
                                <p>Predictive analytics for bail applications with risk assessment based on offense type, precedent analysis, and judicial trends.</p>
                            </div>
                            <div className="feature-card">
                                <div className="feature-icon"><PenTool size={32} strokeWidth={1.5} /></div>
                                <h3>Legal Drafting Assistant</h3>
                                <p>Generate precise legal documents—petitions, contracts, notices—with jurisdiction-specific language and precedent citations.</p>
                            </div>
                            <div className="feature-card">
                                <div className="feature-icon"><Brain size={32} strokeWidth={1.5} /></div>
                                <h3>Decision Support</h3>
                                <p>Strategic counsel based on similar case outcomes, judicial reasoning patterns, and probability-weighted scenario analysis.</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* How It Works Section */}
                <section className="how-it-works" id="how-it-works" style={{ background: 'linear-gradient(135deg, #0a0a0a 0%, #121212 100%)', padding: '5rem 0' }}>
                    <div className="container">
                        {/* Title with horizontal lines */}
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '2rem',
                            marginBottom: '3rem'
                        }}>
                            <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.15)' }}></div>
                            <h2 style={{
                                fontFamily: "'Cormorant Garamond', serif",
                                fontSize: '2.5rem',
                                fontWeight: '600',
                                color: '#FFFFFF',
                                margin: 0,
                                whiteSpace: 'nowrap'
                            }}>How It Works</h2>
                            <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.15)' }}></div>
                        </div>

                        {/* Steps Row */}
                        <div className="hiw-steps-row" style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '1rem',
                            flexWrap: 'wrap'
                        }}>
                            {/* Step 1 */}
                            <div className="hiw-step-card" style={{
                                background: 'rgba(255,255,255,0.05)',
                                border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: '12px',
                                padding: '1.25rem 1.5rem',
                                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.75rem',
                                minWidth: '240px',
                                backdropFilter: 'blur(10px)'
                            }}>
                                <div style={{
                                    width: '36px',
                                    height: '36px',
                                    background: 'rgba(255,255,255,0.1)',
                                    borderRadius: '8px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1.1rem',
                                    color: '#fff'
                                }}><MessageCircle size={20} strokeWidth={1.5} /></div>
                                <span style={{ fontWeight: '500', color: 'rgba(255,255,255,0.9)', fontSize: '0.95rem' }}>Ask a Legal Question</span>
                            </div>

                            {/* Arrow 1 */}
                            <div className="hiw-arrow" style={{ color: 'rgba(255,255,255,0.4)', fontSize: '1.5rem' }}>›</div>

                            {/* Step 2 */}
                            <div className="hiw-step-card" style={{
                                background: 'rgba(255,255,255,0.05)',
                                border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: '12px',
                                padding: '1.25rem 1.5rem',
                                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.75rem',
                                minWidth: '240px',
                                backdropFilter: 'blur(10px)'
                            }}>
                                <div style={{
                                    width: '36px',
                                    height: '36px',
                                    background: 'rgba(255,255,255,0.1)',
                                    borderRadius: '8px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1.1rem',
                                    color: '#fff'
                                }}><Brain size={20} strokeWidth={1.5} /></div>
                                <div>
                                    <span style={{ fontWeight: '500', color: 'rgba(255,255,255,0.9)', fontSize: '0.95rem', display: 'block' }}>AI Analyzes Statutes &</span>
                                    <span style={{ fontWeight: '500', color: 'rgba(255,255,255,0.9)', fontSize: '0.95rem' }}>Case Laws</span>
                                </div>
                            </div>

                            {/* Arrow 2 */}
                            <div className="hiw-arrow" style={{ color: 'rgba(255,255,255,0.4)', fontSize: '1.5rem' }}>›</div>

                            {/* Step 3 */}
                            <div className="hiw-step-card" style={{
                                background: 'rgba(255,255,255,0.05)',
                                border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: '12px',
                                padding: '1.25rem 1.5rem',
                                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.75rem',
                                minWidth: '240px',
                                backdropFilter: 'blur(10px)'
                            }}>
                                <div style={{
                                    width: '36px',
                                    height: '36px',
                                    background: 'rgba(255,255,255,0.1)',
                                    borderRadius: '8px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1.1rem',
                                    color: '#fff'
                                }}><FileText size={20} strokeWidth={1.5} /></div>
                                <span style={{ fontWeight: '500', color: 'rgba(255,255,255,0.9)', fontSize: '0.95rem' }}>Get Structured Legal Insights</span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Trust Section */}
                <section className="trust" id="trust">
                    <div className="container">
                        <div className="trust-content">
                            <div className="trust-text">
                                <h2>Built for Legal Professionals</h2>
                                <p>Legal Nexus AI is trusted by law firms, senior advocates, and legal departments across India for its accuracy, reliability, and unwavering commitment to confidentiality.</p>
                                <p>Every query is encrypted. Every insight is verified. Every document is secured with enterprise-grade protection.</p>
                                <div className="trust-badges">
                                    <div className="badge">
                                        <div className="badge-icon"><Lock size={20} strokeWidth={1.5} /></div>
                                        <div className="badge-text">End-to-End Encrypted</div>
                                    </div>
                                    <div className="badge">
                                        <div className="badge-icon"><CheckCircle size={20} strokeWidth={1.5} /></div>
                                        <div className="badge-text">Legaly Verified</div>
                                    </div>
                                </div>
                            </div>
                            <div className="trust-image">
                                <img src="/trust-image.png" alt="Legal Trust" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px' }} />
                            </div>
                        </div>
                    </div>
                </section>

                {/* AI Demo Section */}
                <section className="ai-demo" id="demo">
                    <div className="container">
                        <div className="section-header">
                            <h2>Experience AI-Powered Drafting</h2>
                            <p>Watch how Legal Nexus transforms your legal writing</p>
                        </div>
                        <div className="demo-interface">
                            <div className="demo-header">
                                <div className="demo-dots">
                                    <div className="dot"></div>
                                    <div className="dot"></div>
                                    <div className="dot"></div>
                                </div>
                                <div className="demo-title">Legal Drafting Assistant</div>
                            </div>
                            <div className="demo-content">
                                <div className="demo-editor drafting-zone">
                                    <h4>Your Input</h4>
                                    <textarea
                                        className="demo-textarea"
                                        ref={textAreaRef}
                                        onInput={handleDemoInput}
                                        defaultValue="Draft a bail application for Section 420 IPC, accused is 65-year-old first-time offender with medical conditions..."
                                        readOnly
                                    />
                                </div>
                                <div className="demo-output">
                                    <h4>AI-Generated Draft</h4>
                                    <div className="ai-response" ref={aiResponseRef}>
                                        <strong>IN THE COURT OF [JURISDICTION]</strong>
                                        <strong>BAIL APPLICATION</strong>
                                        <br /><br />
                                        Respectfully submitted that the applicant, aged 65 years, seeks regular bail in FIR No. [___] under Section 420 IPC.
                                        <br /><br />
                                        <strong>Key Grounds:</strong>
                                        <br />• No prior criminal record (first-time offender)
                                        <br />• Advanced age with documented medical conditions
                                        <br />• Offense punishable with imprisonment up to 7 years (bailable in certain circumstances)
                                        <br />• No likelihood of absconding; deep roots in community
                                        <br /><br />
                                        <strong>Precedent Citations:</strong>
                                        <br />• <em>Sanjay Chandra v. CBI</em> (2012) 1 SCC 40
                                        <br />• <em>Gudikanti Narasimhulu v. Public Prosecutor</em> (1978) 1 SCC 240
                                        <br /><br />
                                        [Continues with full legal structure...]
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Final CTA Section */}
                <section className="final-cta">
                    <h2>The Future of Legal Intelligence Starts Here.</h2>
                    <div className="cta-group" style={{ justifyContent: 'center' }}>
                        <button className="btn-primary" onClick={() => navigate('/register')}>Register</button>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer>
                <div className="container">
                    <div>
                        <div className="footer-brand">Legal Nexus AI</div>
                        <p className="footer-tagline">Where Law Meets Intelligence</p>
                    </div>
                    <div className="footer-section">
                        <h4>Product</h4>
                        <ul>
                            <li><a href="#features">Features</a></li>
                            <li><a href="/pricing" onClick={(e) => { e.preventDefault(); navigate('/pricing'); }}>Pricing</a></li>
                            <li><a href="#">Case Studies</a></li>
                            <li><a href="#">Integrations</a></li>
                        </ul>
                    </div>
                    <div className="footer-section">
                        <h4>Company</h4>
                        <ul>
                            <li><a href="#">About Us</a></li>
                            <li><a href="#">Careers</a></li>
                            <li><a href="#">Legal</a></li>
                            <li><a href="#">Privacy</a></li>
                        </ul>
                    </div>
                    <div className="footer-section">
                        <h4>Resources</h4>
                        <ul>
                            <li><a href="#">Documentation</a></li>
                            <li><a href="#">Support</a></li>
                            <li><a href="#">Blog</a></li>
                            <li><a href="#">Contact</a></li>
                        </ul>
                    </div>
                </div>
                <div className="footer-bottom">
                    © 2026 Legal Nexus AI. All rights reserved.
                </div>
            </footer>
        </div>
    );
}
