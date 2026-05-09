import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const HomePage = () => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const stats = [
    { number: '500+', label: 'Students Enrolled' },
    { number: '40+', label: 'Expert Faculty' },
    { number: '10+', label: 'Programs Offered' },
    { number: '25+', label: 'Years of Excellence' },
  ];

  const programs = [
    { name: 'BCA', full: 'Bachelor of Computer Applications', duration: '4 Years', desc: 'Comprehensive program covering software development, databases, networking and modern computing technologies.' },
    { name: 'BBA', full: 'Bachelor of Business Administration', duration: '4 Years', desc: 'Develop leadership and management skills with a strong foundation in business strategy and entrepreneurship.' },
    { name: 'BBS', full: 'Bachelor of Business Studies', duration: '4 Years', desc: 'In-depth study of commerce, accounting, economics and business management principles.' },
    { name: '+2 Science', full: 'Higher Secondary Science', duration: '2 Years', desc: 'Strong foundation in Physics, Chemistry, Biology and Mathematics for future scientists and engineers.' },
    { name: '+2 Management', full: 'Higher Secondary Management', duration: '2 Years', desc: 'Build core competencies in business, economics and management for a successful career.' },
    { name: '+2 Humanities', full: 'Higher Secondary Humanities', duration: '2 Years', desc: 'Explore social sciences, literature, history and arts with a broad humanistic perspective.' },
  ];

  const facilities = [
    { icon: '🖥️', title: 'Computer Labs', desc: 'State-of-the-art computer labs with high-speed internet and latest software.' },
    { icon: '📚', title: 'Library', desc: 'Extensive collection of books, journals and digital resources for research.' },
    { icon: '🔬', title: 'Science Labs', desc: 'Well-equipped physics, chemistry and biology laboratories.' },
    { icon: '🏟️', title: 'Sports Complex', desc: 'Indoor and outdoor sports facilities for physical development.' },
    { icon: '🎭', title: 'Auditorium', desc: 'Modern auditorium for seminars, cultural events and presentations.' },
    { icon: '🍽️', title: 'Cafeteria', desc: 'Hygienic and affordable food services for students and staff.' },
  ];

  return (
    <div style={{ fontFamily: "'Segoe UI', sans-serif", color: '#2c3e50', overflowX: 'hidden' }}>

      {/* Navbar */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000,
        padding: '1rem 2rem',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        backgroundColor: scrolled ? 'rgba(255,255,255,0.97)' : 'transparent',
        boxShadow: scrolled ? '0 2px 20px rgba(0,0,0,0.1)' : 'none',
        transition: 'all 0.3s ease'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '42px', height: '42px', borderRadius: '50%',
            background: 'linear-gradient(135deg, #1a3a6b, #2980b9)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.2rem', color: 'white', fontWeight: 'bold'
          }}>C</div>
          <div>
            <div style={{ fontWeight: '700', fontSize: '1rem', color: scrolled ? '#1a3a6b' : 'white', lineHeight: 1.2 }}>
              Classmate College
            </div>
            <div style={{ fontSize: '0.7rem', color: scrolled ? '#7f8c8d' : 'rgba(255,255,255,0.8)' }}>
              Kathmandu, Nepal
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
          {['About', 'Programs', 'Facilities', 'Contact'].map(item => (
            <a key={item} href={`#${item.toLowerCase()}`} style={{
              color: scrolled ? '#2c3e50' : 'white',
              textDecoration: 'none', fontWeight: '500', fontSize: '0.95rem',
              transition: 'opacity 0.2s'
            }}
              onMouseEnter={e => e.target.style.opacity = '0.7'}
              onMouseLeave={e => e.target.style.opacity = '1'}
            >{item}</a>
          ))}
          <button
            onClick={() => navigate('/login')}
            style={{
              padding: '0.6rem 1.5rem',
              background: 'linear-gradient(135deg, #1a3a6b, #2980b9)',
              color: 'white', border: 'none', borderRadius: '25px',
              fontWeight: '600', fontSize: '0.95rem', cursor: 'pointer',
              boxShadow: '0 4px 15px rgba(41,128,185,0.4)',
              transition: 'transform 0.2s, box-shadow 0.2s'
            }}
            onMouseEnter={e => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 6px 20px rgba(41,128,185,0.5)'; }}
            onMouseLeave={e => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 4px 15px rgba(41,128,185,0.4)'; }}
          >
            Login
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f2044 0%, #1a3a6b 40%, #2980b9 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        textAlign: 'center', padding: '6rem 2rem 4rem',
        position: 'relative', overflow: 'hidden'
      }}>
        {/* Background circles */}
        {[...Array(5)].map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            width: `${150 + i * 100}px`, height: `${150 + i * 100}px`,
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.05)',
            top: '50%', left: '50%',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none'
          }} />
        ))}

        <div style={{ position: 'relative', zIndex: 1, maxWidth: '800px' }}>
          <div style={{
            display: 'inline-block', padding: '0.4rem 1.2rem',
            background: 'rgba(255,255,255,0.15)', borderRadius: '20px',
            color: 'rgba(255,255,255,0.9)', fontSize: '0.85rem',
            marginBottom: '1.5rem', backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.2)'
          }}>
            Established 1999 · Affiliated to Tribhuvan University
          </div>

          <h1 style={{
            fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
            fontWeight: '800', color: 'white',
            margin: '0 0 1rem 0', lineHeight: 1.1,
            textShadow: '0 2px 20px rgba(0,0,0,0.3)'
          }}>
            Classmate<br />
            <span style={{ color: '#74b9ff' }}>College</span>
          </h1>

          <p style={{
            fontSize: '1.2rem', color: 'rgba(255,255,255,0.85)',
            margin: '0 0 2.5rem 0', lineHeight: 1.7, maxWidth: '600px', marginLeft: 'auto', marginRight: 'auto'
          }}>
            Empowering students with quality education, modern facilities, and a nurturing environment to shape the leaders of tomorrow.
          </p>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => navigate('/login')}
              style={{
                padding: '0.9rem 2.5rem',
                background: 'white', color: '#1a3a6b',
                border: 'none', borderRadius: '30px',
                fontWeight: '700', fontSize: '1rem', cursor: 'pointer',
                boxShadow: '0 8px 25px rgba(0,0,0,0.2)',
                transition: 'transform 0.2s'
              }}
              onMouseEnter={e => e.target.style.transform = 'translateY(-3px)'}
              onMouseLeave={e => e.target.style.transform = 'translateY(0)'}
            >
              Login Portal
            </button>
            <a href="#programs" style={{ textDecoration: 'none' }}>
              <button style={{
                padding: '0.9rem 2.5rem',
                background: 'transparent', color: 'white',
                border: '2px solid rgba(255,255,255,0.6)', borderRadius: '30px',
                fontWeight: '600', fontSize: '1rem', cursor: 'pointer',
                transition: 'all 0.2s'
              }}
                onMouseEnter={e => { e.target.style.background = 'rgba(255,255,255,0.1)'; e.target.style.borderColor = 'white'; }}
                onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.borderColor = 'rgba(255,255,255,0.6)'; }}
              >
                Explore Programs
              </button>
            </a>
          </div>
        </div>

        {/* Scroll indicator */}
        <div style={{
          position: 'absolute', bottom: '2rem', left: '50%', transform: 'translateX(-50%)',
          color: 'rgba(255,255,255,0.5)', fontSize: '0.8rem', textAlign: 'center'
        }}>
          <div style={{ marginBottom: '0.5rem' }}>Scroll to explore</div>
          <div style={{ fontSize: '1.2rem', animation: 'bounce 2s infinite' }}>↓</div>
        </div>
      </section>

      {/* Stats Bar */}
      <section style={{
        background: 'linear-gradient(135deg, #1a3a6b, #2980b9)',
        padding: '3rem 2rem'
      }}>
        <div style={{
          maxWidth: '1000px', margin: '0 auto',
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '2rem', textAlign: 'center'
        }}>
          {stats.map((stat, i) => (
            <div key={i}>
              <div style={{ fontSize: '2.8rem', fontWeight: '800', color: 'white' }}>{stat.number}</div>
              <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.95rem', marginTop: '0.25rem' }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* About Section */}
      <section id="about" style={{ padding: '5rem 2rem', backgroundColor: '#f8f9fa' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', alignItems: 'center' }}>
          <div>
            <div style={{ color: '#2980b9', fontWeight: '600', marginBottom: '0.5rem', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px' }}>About Us</div>
            <h2 style={{ fontSize: '2.2rem', fontWeight: '800', margin: '0 0 1.5rem 0', lineHeight: 1.2 }}>
              A Legacy of Academic Excellence
            </h2>
            <p style={{ color: '#555', lineHeight: 1.8, marginBottom: '1rem' }}>
              Classmate College has been a beacon of quality education in the heart of Kathmandu since 1999. Affiliated with Tribhuvan University, we offer a wide range of undergraduate and higher secondary programs designed to prepare students for the challenges of the modern world.
            </p>
            <p style={{ color: '#555', lineHeight: 1.8, marginBottom: '2rem' }}>
              Our dedicated faculty, modern infrastructure, and student-centric approach create an environment where every student can discover their potential and achieve their academic and professional goals.
            </p>
            <div style={{ display: 'flex', gap: '2rem' }}>
              {[['🎓', 'TU Affiliated'], ['✅', 'UGC Approved'], ['🏆', 'Award Winning']].map(([icon, label]) => (
                <div key={label} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.8rem' }}>{icon}</div>
                  <div style={{ fontSize: '0.8rem', fontWeight: '600', color: '#1a3a6b', marginTop: '0.25rem' }}>{label}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {[
              { bg: 'linear-gradient(135deg, #1a3a6b, #2980b9)', title: 'Our Mission', text: 'To provide accessible, quality education that empowers students to become responsible citizens and professionals.' },
              { bg: 'linear-gradient(135deg, #27ae60, #2ecc71)', title: 'Our Vision', text: 'To be the leading institution in Nepal recognized for academic excellence and holistic student development.' },
              { bg: 'linear-gradient(135deg, #e67e22, #f39c12)', title: 'Core Values', text: 'Integrity, Innovation, Inclusivity and Excellence in everything we do for our students and community.' },
              { bg: 'linear-gradient(135deg, #8e44ad, #9b59b6)', title: 'Our Approach', text: 'Blending traditional values with modern pedagogy to create well-rounded graduates ready for the future.' },
            ].map((card, i) => (
              <div key={i} style={{
                background: card.bg, borderRadius: '12px', padding: '1.5rem',
                color: 'white'
              }}>
                <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem' }}>{card.title}</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', opacity: 0.9, lineHeight: 1.6 }}>{card.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Programs Section */}
      <section id="programs" style={{ padding: '5rem 2rem', backgroundColor: 'white' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <div style={{ color: '#2980b9', fontWeight: '600', marginBottom: '0.5rem', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Academics</div>
            <h2 style={{ fontSize: '2.2rem', fontWeight: '800', margin: 0 }}>Programs We Offer</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {programs.map((prog, i) => (
              <div key={i} style={{
                border: '1px solid #e9ecef', borderRadius: '12px', padding: '1.75rem',
                transition: 'all 0.3s ease', cursor: 'default'
              }}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 10px 30px rgba(41,128,185,0.15)'; e.currentTarget.style.borderColor = '#2980b9'; e.currentTarget.style.transform = 'translateY(-4px)'; }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = '#e9ecef'; e.currentTarget.style.transform = 'translateY(0)'; }}
              >
                <div style={{
                  display: 'inline-block', padding: '0.4rem 1rem',
                  background: 'linear-gradient(135deg, #1a3a6b, #2980b9)',
                  color: 'white', borderRadius: '20px', fontWeight: '700',
                  fontSize: '0.9rem', marginBottom: '1rem'
                }}>{prog.name}</div>
                <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.05rem', color: '#1a3a6b' }}>{prog.full}</h3>
                <div style={{ color: '#2980b9', fontSize: '0.85rem', marginBottom: '0.75rem', fontWeight: '500' }}>Duration: {prog.duration}</div>
                <p style={{ margin: 0, color: '#666', fontSize: '0.9rem', lineHeight: 1.7 }}>{prog.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Facilities Section */}
      <section id="facilities" style={{ padding: '5rem 2rem', backgroundColor: '#f8f9fa' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <div style={{ color: '#2980b9', fontWeight: '600', marginBottom: '0.5rem', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Campus Life</div>
            <h2 style={{ fontSize: '2.2rem', fontWeight: '800', margin: 0 }}>World-Class Facilities</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            {facilities.map((fac, i) => (
              <div key={i} style={{
                backgroundColor: 'white', borderRadius: '12px', padding: '2rem',
                boxShadow: '0 2px 15px rgba(0,0,0,0.06)',
                display: 'flex', gap: '1.25rem', alignItems: 'flex-start',
                transition: 'transform 0.2s'
              }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-4px)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <div style={{ fontSize: '2.2rem', flexShrink: 0 }}>{fac.icon}</div>
                <div>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#1a3a6b', fontSize: '1.05rem' }}>{fac.title}</h4>
                  <p style={{ margin: 0, color: '#666', fontSize: '0.9rem', lineHeight: 1.6 }}>{fac.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section style={{
        padding: '5rem 2rem',
        background: 'linear-gradient(135deg, #0f2044 0%, #1a3a6b 50%, #2980b9 100%)',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '2.2rem', fontWeight: '800', color: 'white', margin: '0 0 1rem 0' }}>
            Ready to Get Started?
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '1.1rem', marginBottom: '2rem', lineHeight: 1.7 }}>
            Access the student management portal to view your results, attendance, assignments and more.
          </p>
          <button
            onClick={() => navigate('/login')}
            style={{
              padding: '1rem 3rem',
              background: 'white', color: '#1a3a6b',
              border: 'none', borderRadius: '30px',
              fontWeight: '700', fontSize: '1.1rem', cursor: 'pointer',
              boxShadow: '0 8px 25px rgba(0,0,0,0.2)',
              transition: 'transform 0.2s'
            }}
            onMouseEnter={e => e.target.style.transform = 'translateY(-3px)'}
            onMouseLeave={e => e.target.style.transform = 'translateY(0)'}
          >
            Login to Portal
          </button>
        </div>
      </section>

      {/* Contact & Footer */}
      <footer id="contact" style={{ backgroundColor: '#0f2044', padding: '3rem 2rem 1.5rem', color: 'rgba(255,255,255,0.8)' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
            <div>
              <h3 style={{ color: 'white', margin: '0 0 1rem 0' }}>Classmate College</h3>
              <p style={{ margin: 0, lineHeight: 1.8, fontSize: '0.9rem' }}>
                Providing quality education and shaping the future of Nepal since 1999.
              </p>
            </div>
            <div>
              <h4 style={{ color: 'white', margin: '0 0 1rem 0' }}>Contact Us</h4>
              <div style={{ fontSize: '0.9rem', lineHeight: 2 }}>
                <div>📍 Kathmandu, Nepal</div>
                <div>📞 +977 9764395096</div>
                <div>✉️ info@classmate.edu.np</div>
              </div>
            </div>
            <div>
              <h4 style={{ color: 'white', margin: '0 0 1rem 0' }}>Quick Links</h4>
              <div style={{ fontSize: '0.9rem', lineHeight: 2 }}>
                <div style={{ cursor: 'pointer' }} onClick={() => navigate('/login')}>Student Portal</div>
                <div style={{ cursor: 'pointer' }} onClick={() => navigate('/register/student')}>Student Registration</div>
                <div style={{ cursor: 'pointer' }} onClick={() => navigate('/register/teacher')}>Teacher Registration</div>
              </div>
            </div>
            <div>
              <h4 style={{ color: 'white', margin: '0 0 1rem 0' }}>Office Hours</h4>
              <div style={{ fontSize: '0.9rem', lineHeight: 2 }}>
                <div>Sun – Fri: 7:00 AM – 5:00 PM</div>
                <div>Saturday: 8:00 AM – 1:00 PM</div>
              </div>
            </div>
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1.5rem', textAlign: 'center', fontSize: '0.85rem', color: 'rgba(255,255,255,0.5)' }}>
            © {new Date().getFullYear()} Classmate College. All rights reserved. | Powered by ClassMate SMS
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(8px); }
        }
        html { scroll-behavior: smooth; }
      `}</style>
    </div>
  );
};

export default HomePage;
