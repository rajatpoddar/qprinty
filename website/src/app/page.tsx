"use client";

import { motion } from "framer-motion";
import ScrollProgressBar from "@/components/ScrollProgressBar";
import ScrollToTop from "@/components/ScrollToTop";
import Footer from "@/components/Footer";

export default function Home() {
  const fadeInUp = {
    initial: { opacity: 0, y: 30 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6 }
  };

  const staggerContainer = {
    animate: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-500 selection:text-white">
      <ScrollProgressBar />
      <ScrollToTop />
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex-shrink-0 flex items-center gap-2">
              <img src="/logo.png" alt="ezPrint" className="w-8 h-8 rounded-full" />
              <span className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">ezPrint</span>
              <span className="text-sm text-slate-500 font-medium hidden sm:block">by Poddar Solutions</span>
            </div>
            <nav className="hidden md:flex space-x-8">
              <a href="#problem" className="text-slate-600 hover:text-indigo-600 font-medium transition-colors">The Problem</a>
              <a href="#how-it-works" className="text-slate-600 hover:text-indigo-600 font-medium transition-colors">How it Works</a>
              <a href="#benefits" className="text-slate-600 hover:text-indigo-600 font-medium transition-colors">Benefits</a>
            </nav>
            <div className="flex items-center">
              <a href="#get-started" className="bg-indigo-600 text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-indigo-700 transition shadow-lg shadow-indigo-200">
                Download App
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-24 pb-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            <motion.h1 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 mb-8"
            >
              The Modern Printing <br className="hidden md:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Platform for Cyber Cafes</span>
            </motion.h1>
            <motion.p 
              {...fadeInUp}
              className="text-xl md:text-2xl text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed"
            >
              Ditch the pen drives and WhatsApp chats. Streamline your print queue, accept jobs via QR code, and boost your revenue with ezPrint.
            </motion.p>
            <motion.div 
              {...fadeInUp}
              transition={{ delay: 0.2 }}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <a href="#get-started" className="px-8 py-4 bg-indigo-600 text-white rounded-full text-lg font-semibold hover:bg-indigo-700 transition shadow-xl shadow-indigo-600/20">
                Try ezPrint Today
              </a>
              <a href="#how-it-works" className="px-8 py-4 bg-white text-indigo-600 rounded-full text-lg font-semibold border border-indigo-100 hover:border-indigo-300 hover:bg-indigo-50 transition shadow-sm">
                See How it Works
              </a>
            </motion.div>
          </div>
        </div>
        
        {/* Animation Placeholder */}
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 1 }}
          className="max-w-5xl mx-auto mt-20 px-4 sm:px-6 relative"
        >
          <div className="aspect-[16/9] w-full rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 shadow-2xl overflow-hidden relative flex items-center justify-center border border-slate-700 group">
            <div className="absolute inset-0 bg-slate-800/50 mix-blend-overlay"></div>
            <div className="text-center z-10 p-6">
              <motion.div 
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                className="w-20 h-20 bg-indigo-500/20 rounded-full flex items-center justify-center mx-auto mb-6 backdrop-blur-md border border-indigo-500/30"
              >
                <svg className="w-10 h-10 text-indigo-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </motion.div>
              <h3 className="text-white font-bold text-2xl mb-2">Interactive Product Demo</h3>
              <p className="text-slate-400 font-medium text-lg max-w-sm mx-auto">Animation placeholder showing the ezPrint dashboard and real-time mobile tracking.</p>
            </div>
            
            {/* UI Mockup Details */}
            <div className="absolute top-4 left-4 right-4 h-8 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400"></div>
              <div className="w-3 h-3 rounded-full bg-amber-400"></div>
              <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 opacity-50"></div>
          </div>
        </motion.div>
      </section>

      {/* Problem vs Solution */}
      <section id="problem" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">The Old Way vs The ezPrint Way</h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">Stop wasting time with inefficient file transfers and messy queues.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
            {/* The Problem */}
            <motion.div 
              initial="initial"
              whileInView="animate"
              viewport={{ once: true }}
              variants={staggerContainer}
              className="bg-red-50/50 rounded-3xl p-8 lg:p-10 border border-red-100"
            >
              <h3 className="text-2xl font-bold text-red-900 mb-8 flex items-center gap-3">
                <span className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 text-red-600 text-xl shadow-sm">❌</span>
                The Problem
              </h3>
              <ul className="space-y-6">
                {[
                  "Customers plugging in virus-infected pen drives",
                  "Scattered files across WhatsApp, email & Bluetooth",
                  "Constant interruptions: 'Bhaiya, mera print aya?'",
                  "Manual page counting and confusing price calculations",
                  "No clear queue system during peak hours"
                ].map((item, i) => (
                  <motion.li key={i} variants={fadeInUp} className="flex items-start gap-4">
                    <span className="mt-1 flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full bg-red-200 text-red-600 text-sm font-bold">•</span>
                    <span className="text-lg text-red-900/80 font-medium">{item}</span>
                  </motion.li>
                ))}
              </ul>
            </motion.div>

            {/* The Solution */}
            <motion.div 
              initial="initial"
              whileInView="animate"
              viewport={{ once: true }}
              variants={staggerContainer}
              className="bg-indigo-50 rounded-3xl p-8 lg:p-10 border border-indigo-100 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-indigo-200 rounded-full blur-3xl opacity-50 pointer-events-none"></div>
              
              <h3 className="text-2xl font-bold text-indigo-900 mb-8 flex items-center gap-3 relative z-10">
                <span className="flex items-center justify-center w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 text-xl shadow-sm">✅</span>
                The ezPrint Solution
              </h3>
              <ul className="space-y-6 relative z-10">
                {[
                  "Scan QR & upload directly from customer's phone",
                  "All files organized in one centralized dashboard",
                  "Customers track print status live on their screens",
                  "Automated per-page B/W & Color price calculation",
                  "Organized digital queue with unique token numbers"
                ].map((item, i) => (
                  <motion.li key={i} variants={fadeInUp} className="flex items-start gap-4">
                    <div className="mt-1 flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full bg-indigo-200 text-indigo-700">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <span className="text-lg text-indigo-900/80 font-medium">{item}</span>
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="how-it-works" className="py-24 bg-slate-900 text-white relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-indigo-500 to-transparent opacity-50"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-20">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">How It Works in 3 Simple Steps</h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">Seamless experience for both you and your customers.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 lg:gap-12 relative">
            {/* Connecting line */}
            <div className="hidden md:block absolute top-[6rem] left-[15%] right-[15%] h-0.5 bg-gradient-to-r from-indigo-500/20 via-indigo-500/80 to-indigo-500/20 z-0"></div>

            {[
              {
                step: "01",
                title: "Scan & Upload",
                desc: "Customer scans the QR code at your desk and uploads their documents via a robust mobile portal.",
                icon: "📱",
                color: "from-blue-500 to-cyan-500"
              },
              {
                step: "02",
                title: "Review & Calculate",
                desc: "Job appears instantly on your ezPrint dashboard. Set page count, print type, and auto-calculate total price.",
                icon: "🖨️",
                color: "from-indigo-500 to-purple-500"
              },
              {
                step: "03",
                title: "Print & Notify",
                desc: "Click Accept. The document prints, and the customer's phone updates automatically to 'Completed'.",
                icon: "✅",
                color: "from-emerald-400 to-teal-500"
              }
            ].map((feature, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.2, duration: 0.6 }}
                className="relative bg-slate-800/80 backdrop-blur-sm rounded-3xl p-8 border border-slate-700 hover:border-indigo-500/50 transition-all group z-10 block"
              >
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center font-bold text-2xl shadow-lg mb-8 shadow-indigo-500/20 text-white transform group-hover:-translate-y-2 transition-transform duration-300`}>
                  {feature.icon}
                </div>
                
                <h3 className="text-2xl font-bold mb-3 flex items-center gap-3">
                  <span className="text-sm font-bold text-indigo-400 tracking-wider">STEP {feature.step}</span>
                  <br className="md:hidden" />
                </h3>
                <h4 className="text-xl font-bold text-white mb-4">{feature.title}</h4>
                <p className="text-slate-400 leading-relaxed text-lg">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Cafe Owner Benefits */}
      <section id="benefits" className="py-24 bg-slate-50 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center gap-12 lg:gap-20">
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="md:w-1/2 w-full"
            >
              <div className="relative mx-auto max-w-md md:max-w-none">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-400 to-purple-400 blur-[60px] opacity-20 rounded-full"></div>
                <div className="relative bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-2xl">
                  <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
                    <h4 className="font-bold text-slate-800 text-lg">Live Queue</h4>
                    <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold tracking-wider">3 ACTIVE</span>
                  </div>
                  <div className="space-y-4">
                    {[
                      { name: "Aadhar_Card.pdf", pages: "1 pg • Color", price: "₹10", status: "Printing", active: true },
                      { name: "Assignment_Final.docx", pages: "15 pgs • B/W", price: "₹30", status: "Queued", active: false },
                      { name: "Tickets.pdf", pages: "2 pgs • B/W", price: "₹4", status: "Completed", active: false }
                    ].map((job, i) => (
                      <div key={i} className={`flex items-center gap-4 p-4 rounded-2xl ${job.active ? 'bg-indigo-50 border border-indigo-200 shadow-sm shadow-indigo-100' : 'bg-slate-50 border border-slate-100'}`}>
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl shadow-sm ${job.active ? 'bg-white text-indigo-500' : 'bg-white text-slate-400'}`}>
                          {i === 0 ? '🖼️' : i === 1 ? '📘' : '📕'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h5 className="font-bold text-slate-800 text-sm truncate">{job.name}</h5>
                          <p className="text-xs text-slate-500 mt-1">{job.pages}</p>
                        </div>
                        <div className="text-right flex flex-col items-end">
                          <span className="block font-bold text-slate-800">{job.price}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 uppercase tracking-wider ${
                            job.status === 'Printing' ? 'bg-indigo-100 text-indigo-700' : 
                            job.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 
                            'bg-amber-100 text-amber-700'
                          }`}>
                            {job.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="md:w-1/2"
            >
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-6">Designed specifically for Cafe Owners</h2>
              <p className="text-lg text-slate-600 mb-10 leading-relaxed">
                ezPrint is built from the ground up to solve the exact pain points cyber cafe operators face every single day.
              </p>
              
              <ul className="space-y-8">
                {[
                  { title: "Zero Malware Risk", text: "No more plugging in sketchy pen drives. 100% cloud-based file transfers.", icon: "🛡️" },
                  { title: "No App Installation", text: "Customers use their default browser. Frictionless zero-install experience.", icon: "⚡" },
                  { title: "Auto File Deletion", text: "Files are automatically purged from the cloud, ensuring customer privacy.", icon: "🗑️" },
                  { title: "Offline Resilience", text: "Internet drops? ezPrint pauses the queue and automatically catches up when online.", icon: "🌐" }
                ].map((benefit, i) => (
                  <li key={i} className="flex gap-5">
                    <div className="flex-shrink-0 mt-1">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-100 flex items-center justify-center text-2xl shadow-sm border border-indigo-50">
                        {benefit.icon}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-slate-900 mb-2">{benefit.title}</h4>
                      <p className="text-slate-600 leading-relaxed text-base">{benefit.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Download Section */}
      <section id="get-started" className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-indigo-900"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-900 to-indigo-800 mix-blend-multiply"></div>
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-600 rounded-full blur-[100px] opacity-60"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-500 rounded-full blur-[100px] opacity-60"></div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="inline-block mb-6 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-indigo-200 font-semibold tracking-wider text-sm uppercase"
          >
            Get Started Today
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-6 tracking-tight"
          >
            Ready to upgrade your print station?
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-xl text-indigo-100/90 mb-10 max-w-2xl mx-auto leading-relaxed"
          >
            Download the ezPrint desktop app for Windows and install it on your cafe PC. Free to use, no subscription required.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <a
              href="https://github.com/rajatpoddar/qprinty/releases/latest/download/ezPrint-Desktop-Setup.exe"
              className="group flex items-center gap-3 px-8 py-4 bg-white text-indigo-700 rounded-full text-lg font-bold hover:bg-indigo-50 transition shadow-2xl shadow-indigo-900/40"
            >
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17 12h-4V4h-2v8H7l5 5 5-5zm-9 6v2h8v-2H8z"/>
              </svg>
              Download for Windows
              <span className="text-xs font-semibold bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full">.exe</span>
            </a>
            <a
              href="https://github.com/rajatpoddar/qprinty/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-6 py-4 bg-white/10 text-white rounded-full text-base font-semibold border border-white/20 hover:bg-white/20 transition"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
              </svg>
              View all releases
            </a>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.5 }}
            className="mt-8 text-sm text-indigo-300 font-medium"
          >
            Windows 10/11 · 64-bit · Free &amp; Open Source · Brought to you by Poddar Solutions
          </motion.p>
        </div>
      </section>

      <Footer />
    </div>
  );
}
