/**
 * app.js — Main Application Logic for PT Aksara Riksa Perdana
 * Handles View Routing, Authentication, and User State Management.
 */

document.addEventListener('DOMContentLoaded', () => {

  // ==========================================
  // ===== SECTION 1: DOM ELEMENT REFERENCES =====
  // ==========================================
  const viewLoading = document.getElementById('view-loading');
  const viewLogin = document.getElementById('view-login');
  const viewEmployeeForm = document.getElementById('view-employee-form');
  const viewAuditorDashboard = document.getElementById('view-auditor-dashboard');

  const formLogin = document.getElementById('form-login');
  const inputEmail = document.getElementById('input-email');
  const inputPassword = document.getElementById('input-password');
  const btnLogin = document.getElementById('btn-login');
  const loginError = document.getElementById('login-error');

  const formSubmission = document.getElementById('form-submission');
  const selectMonth = document.getElementById('select-month');
  const selectYear = document.getElementById('select-year');
  const inputCapaian = document.getElementById('input-capaian');
  const inputKendala = document.getElementById('input-kendala');
  const inputSolusi = document.getElementById('input-solusi');
  const inputFile = document.getElementById('input-file');
  const fileNameContainer = document.getElementById('file-name-container');
  const selectedFileName = document.getElementById('selected-file-name');
  const btnRemoveFile = document.getElementById('btn-remove-file');
  const formStatus = document.getElementById('form-status');
  const btnSubmit = document.getElementById('btn-submit');

  const employeeUserEmail = document.getElementById('employee-user-email');
  const auditorUserEmail = document.getElementById('auditor-user-email');

  const statTotal = document.getElementById('stat-total');
  const statMonth = document.getElementById('stat-month');
  const statEmployees = document.getElementById('stat-employees');

  const filterMonth = document.getElementById('filter-month');
  const filterYear = document.getElementById('filter-year');
  const btnFilter = document.getElementById('btn-filter');
  const tableSubmissions = document.getElementById('table-submissions');
  const tableRecordCount = document.getElementById('table-record-count');

  // Select all logout buttons
  const logoutButtons = document.querySelectorAll('.btn-logout');

  // Global variables to store state
  let currentFile = null;
  let allSubmissions = [];
  let currentUserName = '';

  // ==========================================
  // ===== SECTION 2: VIEW ROUTER =============
  // ==========================================

  /**
   * Switches the active viewport by toggling the "hidden" class.
   * @param {string} viewName - The name of the view to display ('loading', 'login', 'employee-form', 'auditor-dashboard')
   */
  function showView(viewName) {
    // Hide all view elements
    viewLoading.classList.add('hidden');
    viewLogin.classList.add('hidden');
    viewEmployeeForm.classList.add('hidden');
    viewAuditorDashboard.classList.add('hidden');

    // Show the target view element
    if (viewName === 'loading') {
      viewLoading.classList.remove('hidden');
    } else if (viewName === 'login') {
      viewLogin.classList.remove('hidden');
    } else if (viewName === 'employee-form') {
      viewEmployeeForm.classList.remove('hidden');
    } else if (viewName === 'auditor-dashboard') {
      viewAuditorDashboard.classList.remove('hidden');
    }
  }

  // ==========================================
  // ===== SECTION 3: AUTH STATE OBSERVER =====
  // ==========================================

  // Attach state observer on Supabase Auth
  window.supabase.auth.onAuthStateChange(async (event, session) => {
    const user = session?.user || null;

    if (!user) {
      // Clear input fields and reset views
      inputEmail.value = '';
      inputPassword.value = '';
      if (formSubmission) formSubmission.reset();
      resetFileInput();
      
      showView('login');
      return;
    }

    try {
      // Fetch user role from Supabase "users" table
      const { data: userData, error: fetchError } = await window.supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (fetchError || !userData) {
        // Sign out automatically if user record does not exist in db
        await window.supabase.auth.signOut();
        showLoginError('Akun tidak ditemukan dalam sistem.');
        return;
      }

      const role = userData.role;
      currentUserName = userData.name || userData.displayName || user.user_metadata?.displayName || user.email;

      if (role === 'auditor') {
        // Update auditor email display in header
        if (auditorUserEmail) {
          auditorUserEmail.textContent = user.email;
          auditorUserEmail.classList.remove('hidden');
        }
        showView('auditor-dashboard');
        // loadDashboard will be fully defined in Phase 5
        if (typeof loadDashboard === 'function') {
          loadDashboard();
        } else {
          console.log('loadDashboard function is not defined yet.');
        }
      } else if (role === 'karyawan') {
        // Update employee email display in header
        if (employeeUserEmail) {
          employeeUserEmail.textContent = user.email;
          employeeUserEmail.classList.remove('hidden');
        }
        showView('employee-form');
      } else {
        // Unknown role - Sign out for security
        await window.supabase.auth.signOut();
        showLoginError('Kredensial atau peran tidak sah.');
      }

    } catch (error) {
      console.error('Error fetching user data:', error);
      await window.supabase.auth.signOut();
      showLoginError('Terjadi kesalahan sistem saat memverifikasi akun Anda.');
    }
  });

  // ==========================================
  // ===== SECTION 4: LOGIN HANDLER ===========
  // ==========================================

  /**
   * Helper function to show login error messages
   * @param {string} message - Message text to display
   */
  function showLoginError(message) {
    if (loginError) {
      const spanElement = loginError.querySelector('span');
      if (spanElement) spanElement.textContent = message;
      loginError.classList.remove('hidden');
    }
  }

  // Form submission / login click handler
  if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();

      const email = inputEmail.value.trim();
      const password = inputPassword.value;

      // Clear previous error message
      if (loginError) loginError.classList.add('hidden');

      // Set loading state
      btnLogin.disabled = true;
      btnLogin.innerHTML = `
        <svg class="animate-spin h-5 w-5 mr-2 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span>Memuat...</span>
      `;

      try {
        const { data, error } = await window.supabase.auth.signInWithPassword({
          email: email,
          password: password,
        });
        if (error) throw error;
      } catch (error) {
        console.error('Authentication Error:', error);
        
        // Map Supabase / general error messages to user-friendly messages
        let message = error.message || 'Login gagal. Periksa kembali kredensial Anda.';
        if (message.includes('Invalid login credentials')) {
          message = 'Email atau password salah / tidak terdaftar.';
        }

        showLoginError(message);

        // Reset login button state
        btnLogin.disabled = false;
        btnLogin.innerHTML = 'Masuk ke Sistem';
      }
    });
  }

  // ==========================================
  // ===== SECTION 5: LOGOUT HANDLER ==========
  // ==========================================

  /**
   * Handles user sign out
   */
  async function handleLogout() {
    try {
      showView('loading');
      await window.supabase.auth.signOut();
    } catch (error) {
      console.error('Logout error:', error);
      alert('Gagal mengeluarkan akun. Silakan coba kembali.');
    }
  }

  // Attach click listener to all logout buttons found in document
  logoutButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      handleLogout();
    });
  });

  // ==========================================
  // ===== SECTION 6: FORM SUBMISSION HANDLER =
  // ==========================================

  const monthMap = {
    "Januari": 1,
    "Februari": 2,
    "Maret": 3,
    "April": 4,
    "Mei": 5,
    "Juni": 6,
    "Juli": 7,
    "Agustus": 8,
    "September": 9,
    "Oktober": 10,
    "November": 11,
    "Desember": 12
  };

  /**
   * Reset file input elements to their initial state.
   */
  function resetFileInput() {
    if (inputFile) inputFile.value = '';
    if (fileNameContainer) fileNameContainer.classList.add('hidden');
    if (selectedFileName) selectedFileName.textContent = '';
    currentFile = null;
  }

  if (formSubmission) {
    formSubmission.addEventListener('submit', async (e) => {
      e.preventDefault();

      const { data: { user: currentUser }, error: authError } = await window.supabase.auth.getUser();
      if (authError || !currentUser) {
        showFormStatus('Anda harus login terlebih dahulu.', 'error');
        return;
      }

      // Read form values
      const monthName = selectMonth.value;
      const yearStr = selectYear.value;
      const capaian = inputCapaian.value.trim();
      const kendala = inputKendala.value.trim();
      const solusi = inputSolusi.value.trim();

      // Step 1 — Validation
      if (!monthName || !yearStr || !capaian || !kendala || !solusi) {
        showFormStatus('❌ Mohon lengkapi semua field teks yang diperlukan.', 'error');
        return;
      }

      const monthNumber = monthMap[monthName] || 1;
      const yearNumber = parseInt(yearStr, 10);

      // Step 2 — UI Lock
      btnSubmit.disabled = true;
      const originalBtnHtml = btnSubmit.innerHTML;
      btnSubmit.innerHTML = `
        <svg class="animate-spin h-5 w-5 mr-2 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span>Mengirim...</span>
      `;
      showFormStatus('Sedang mengunggah data...', 'info');

      try {
        let foto_url = null;

        // Step 3 — File Upload (if file selected)
        if (currentFile) {
          // Double check validation before uploading
          if (currentFile.size > 10 * 1024 * 1024) {
            throw new Error('File terlalu besar (maks. 10MB)');
          }
          const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
          if (!allowedTypes.includes(currentFile.type)) {
            throw new Error('Format file harus berupa JPG, JPEG, PNG, atau PDF.');
          }

          const fileExtension = currentFile.name.split('.').pop();
          const cleanFileName = `${Date.now()}_${currentFile.name.replace(/[^a-zA-Z0-9]/g, '_')}.${fileExtension}`;
          const storagePath = `${currentUser.id}/${cleanFileName}`;
          
          const { data: uploadData, error: uploadError } = await window.supabase.storage
            .from('submissions')
            .upload(storagePath, currentFile, {
              cacheControl: '3600',
              upsert: false
            });

          if (uploadError) throw uploadError;

          // Get Public URL
          const { data: { publicUrl } } = window.supabase.storage
            .from('submissions')
            .getPublicUrl(storagePath);

          foto_url = publicUrl;
        }

        // Step 4 — Supabase Database Write
        const { error: insertError } = await window.supabase
          .from('submissions')
          .insert({
            uid: currentUser.id,
            email: currentUser.email,
            email_user: currentUser.email,
            month: monthNumber,
            monthName: monthName,
            year: yearNumber,
            capaian: capaian,
            kendala: kendala,
            solusi: solusi,
            foto_url: foto_url
          });

        if (insertError) throw insertError;

        // Step 5 — Success State
        showFormStatus('✅ Laporan berhasil dikirim! Terima kasih.', 'success');
        
        // Reset form fields
        formSubmission.reset();
        resetFileInput();

      } catch (error) {
        // Step 6 — Error State
        console.error('Error submitting report:', error);
        showFormStatus(`❌ Gagal mengirim: ${error.message}`, 'error');
      } finally {
        // Re-enable submit button
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = originalBtnHtml;
      }
    });
  }

  /**
   * Helper to display form submission statuses
   * @param {string} message - Message to be displayed
   * @param {string} type - Message type ('info', 'success', 'error')
   */
  function showFormStatus(message, type) {
    if (!formStatus) return;

    formStatus.classList.remove('hidden', 'bg-blue-50', 'text-blue-700', 'border-blue-100', 'bg-green-50', 'text-green-700', 'border-green-100', 'bg-red-50', 'text-red-700', 'border-red-100');

    if (type === 'success') {
      formStatus.classList.add('bg-green-50', 'text-green-700', 'border-green-100');
    } else if (type === 'error') {
      formStatus.classList.add('bg-red-50', 'text-red-700', 'border-red-100');
    } else {
      formStatus.classList.add('bg-blue-50', 'text-blue-700', 'border-blue-100');
    }

    formStatus.textContent = message;
    formStatus.classList.remove('hidden');
  }

  // ==========================================
  // ===== SECTION 7: FILE INPUT PREVIEW =====
  // ==========================================

  if (inputFile) {
    inputFile.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        // Validate file size (10MB maximum)
        if (file.size > 10 * 1024 * 1024) {
          alert('File terlalu besar (maks. 10MB)');
          resetFileInput();
          return;
        }

        // Validate content type
        const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
        if (!allowedTypes.includes(file.type)) {
          alert('Format file harus berupa JPG, JPEG, PNG, atau PDF.');
          resetFileInput();
          return;
        }

        currentFile = file;
        selectedFileName.textContent = file.name;
        fileNameContainer.classList.remove('hidden');
      } else {
        resetFileInput();
      }
    });
  }

  // Handle file remove click
  if (btnRemoveFile) {
    btnRemoveFile.addEventListener('click', (e) => {
      e.preventDefault();
      resetFileInput();
    });
  }

  // ==========================================
  // ===== SECTION 8: loadDashboard() =========
  // ==========================================

  /**
   * Fetches all submissions from Supabase, order by date submitted descending.
   */
  async function loadDashboard() {
    try {
      showView('loading');
      
      const { data, error } = await window.supabase
        .from('submissions')
        .select('*');

      if (error) throw error;

      // Sort client-side by id descending, or fallback to year/month if id is missing
      let sortedData = data || [];
      sortedData.sort((a, b) => {
        if (a.id && b.id) {
          return Number(b.id) - Number(a.id);
        }
        if (a.year !== b.year) {
          return b.year - a.year;
        }
        return b.month - a.month;
      });

      allSubmissions = sortedData;

      showView('auditor-dashboard');
      renderTable(allSubmissions);
      updateStats(allSubmissions);

    } catch (error) {
      console.error('Error fetching submissions for dashboard:', error);
      alert('Gagal memuat data laporan: ' + error.message);
      showView('auditor-dashboard');
    }
  }

  // Expose the loadDashboard function globally so it can be called in Section 3
  window.loadDashboard = loadDashboard;

  // ==========================================
  // ===== SECTION 9: renderTable(data) ======
  // ==========================================

  /**
   * Helper to truncate text with ellipsis.
   * @param {string} text - The text to truncate.
   * @param {number} maxLength - Maximum allowable length.
   */
  function truncateText(text, maxLength) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  }

  /**
   * Escape HTML to prevent XSS.
   * @param {string} unsafe - The unsafe text.
   */
  function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Renders a list of submissions into the table body.
   * @param {Array} data - The array of submissions.
   */
  function renderTable(data) {
    if (!tableSubmissions) return;
    tableSubmissions.innerHTML = '';

    if (tableRecordCount) {
      tableRecordCount.textContent = `Menampilkan ${data.length} laporan`;
    }

    if (data.length === 0) {
      tableSubmissions.innerHTML = `
        <tr class="empty-state-row">
          <td colspan="9" class="px-6 py-10 text-center text-slate-400 font-medium">
            <div class="flex flex-col items-center justify-center space-y-2">
              <svg class="h-8 w-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0a2 2 0 01-2 2H6a2 2 0 01-2-2m16 0V9a2 2 0 00-2-2H6a2 2 0 00-2 2v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <span>Belum ada data laporan.</span>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    data.forEach((sub, index) => {
      const tr = document.createElement('tr');
      
      // Alternating row styling
      if (index % 2 === 1) {
        tr.className = 'bg-slate-50 hover:bg-slate-100/80 transition-colors duration-150';
      } else {
        tr.className = 'hover:bg-slate-100/80 transition-colors duration-150';
      }

      const truncatedCapaian = truncateText(sub.capaian, 100);
      const truncatedKendala = truncateText(sub.kendala, 80);
      const truncatedSolusi = truncateText(sub.solusi, 80);

      const escapedCapaian = escapeHtml(sub.capaian);
      const escapedKendala = escapeHtml(sub.kendala);
      const escapedSolusi = escapeHtml(sub.solusi);

      let fileCell = '<span class="text-slate-400 font-light">-</span>';
      const fileUrlToUse = sub.foto_url || sub.fileUrl;
      if (fileUrlToUse) {
        fileCell = `
          <a href="${fileUrlToUse}" target="_blank" class="text-blue-600 hover:text-blue-800 hover:underline font-semibold flex items-center space-x-1 transition-colors">
            <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
            </svg>
            <span>Lihat File</span>
          </a>
        `;
      }

      let formattedDate = '-';
      const rawDate = sub.created_at || sub.submittedAt || sub.submitted_at;
      if (rawDate) {
        const d = new Date(rawDate);
        if (!isNaN(d.getTime())) {
          formattedDate = d.toLocaleString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }).replace(/\./g, ':');
        }
      } else {
        formattedDate = `${sub.monthName || ''} ${sub.year || ''}`.trim() || '-';
      }

      const userDisplayName = sub.email_user || sub.displayName || sub.email || 'Karyawan';

      tr.innerHTML = `
        <td class="px-3 py-3.5 text-center font-medium text-slate-400 border-b border-slate-100">${index + 1}</td>
        <td class="px-3 py-3.5 font-bold text-slate-900 border-b border-slate-100">${escapeHtml(userDisplayName)}</td>
        <td class="px-3 py-3.5 text-slate-500 border-b border-slate-100 text-xs font-medium">${escapeHtml(sub.email)}</td>
        <td class="px-3 py-3.5 font-semibold text-slate-700 border-b border-slate-100 w-28">${escapeHtml(sub.monthName)} ${sub.year}</td>
        <td class="px-3 py-3.5 text-slate-600 border-b border-slate-100 text-xs" title="${escapedCapaian}">${escapeHtml(truncatedCapaian)}</td>
        <td class="px-3 py-3.5 text-slate-600 border-b border-slate-100 text-xs" title="${escapedKendala}">${escapeHtml(truncatedKendala)}</td>
        <td class="px-3 py-3.5 text-slate-600 border-b border-slate-100 text-xs" title="${escapedSolusi}">${escapeHtml(truncatedSolusi)}</td>
        <td class="px-3 py-3.5 border-b border-slate-100 w-24">${fileCell}</td>
        <td class="px-3 py-3.5 text-slate-400 text-[11px] border-b border-slate-100 w-32 font-semibold">${formattedDate}</td>
      `;

      tableSubmissions.appendChild(tr);
    });
  }

  // ==========================================
  // ===== SECTION 10: updateStats(data) =====
  // ==========================================

  /**
   * Recalculates stats cards based on given array of submissions.
   * @param {Array} data - The dataset to process.
   */
  function updateStats(data) {
    if (statTotal) {
      statTotal.textContent = data.length;
    }

    const now = new Date();
    const currentMonthNum = now.getMonth() + 1; // getMonth() is 0-indexed
    const currentYearNum = now.getFullYear();

    // Stats counting for current month/year
    const thisMonthCount = data.filter((sub) => {
      return sub.month === currentMonthNum && sub.year === currentYearNum;
    }).length;

    if (statMonth) {
      statMonth.textContent = thisMonthCount;
    }

    // Unique employees (counted via unique uids)
    const uniqueUids = new Set(data.map((sub) => sub.uid));
    if (statEmployees) {
      statEmployees.textContent = uniqueUids.size;
    }
  }

  // ==========================================
  // ===== SECTION 11: FILTER HANDLER ========
  // ==========================================

  if (btnFilter) {
    btnFilter.addEventListener('click', (e) => {
      e.preventDefault();

      const mFilter = filterMonth.value;
      const yFilter = filterYear.value;

      let filtered = [...allSubmissions];

      if (mFilter !== 'all') {
        filtered = filtered.filter(sub => sub.monthName === mFilter);
      }

      if (yFilter !== 'all') {
        filtered = filtered.filter(sub => sub.year === parseInt(yFilter, 10));
      }

      renderTable(filtered);
      updateStats(filtered);
    });
  }

  // ==========================================
  // ===== PRINT / EXPORT EVENT HANDLER ======
  // ==========================================

  const btnPrint = document.getElementById('btn-print');
  if (btnPrint) {
    btnPrint.addEventListener('click', (e) => {
      e.preventDefault();
      window.focus();
      window.print();
    });
  }

  const btnExport = document.getElementById('btn-export');
  if (btnExport) {
    btnExport.addEventListener('click', (e) => {
      e.preventDefault();
      try {
        if (!allSubmissions || allSubmissions.length === 0) {
          alert('Tidak ada data yang dapat diekspor.');
          return;
        }

        const mFilter = filterMonth ? filterMonth.value : 'all';
        const yFilter = filterYear ? filterYear.value : 'all';

        let dataToExport = [...allSubmissions];

        if (mFilter !== 'all') {
          dataToExport = dataToExport.filter(sub => sub.monthName === mFilter);
        }

        if (yFilter !== 'all') {
          dataToExport = dataToExport.filter(sub => sub.year === parseInt(yFilter, 10));
        }

        if (dataToExport.length === 0) {
          alert('Tidak ada data setelah filter diterapkan untuk diekspor.');
          return;
        }

        const exportData = dataToExport.map((item, idx) => {
          return {
            'No': idx + 1,
            'UID': item.uid || '',
            'Email': item.email || '',
            'Nama Karyawan': item.email_user || item.displayName || item.email || 'Karyawan',
            'Bulan': item.monthName || '',
            'Tahun': item.year || '',
            'Capaian Progress': item.capaian || '',
            'Kendala': item.kendala || '',
            'Solusi': item.solusi || '',
            'File URL': item.fileUrl || item.foto_url || ''
          };
        });

        if (!window.XLSX) {
          throw new Error('Pustaka SheetJS XLSX gagal dimuat. Silakan muat ulang halaman.');
        }

        // Create a new sheet using SheetJS
        const worksheet = window.XLSX.utils.json_to_sheet(exportData);
        const workbook = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(workbook, worksheet, 'Laporan Progress');

        // Write file and trigger download
        window.XLSX.writeFile(workbook, `Laporan_Progress_Bulanan_${new Date().toISOString().slice(0, 10)}.xlsx`);

      } catch (error) {
        console.error("Export Failed:", error);
        alert('Gagal mengekspor data ke Excel: ' + error.message);
      }
    });
  }

});
