// Firebase Config (الخاص بك)
const firebaseConfig = {
  apiKey: "AIzaSyC1HLHZulJZXRvWPI-JvRADhXPgSBYCCz0",
  authDomain: "page-html-8bdbb.firebaseapp.com",
  projectId: "page-html-8bdbb",
  storageBucket: "page-html-8bdbb.firebasestorage.app",
  messagingSenderId: "55961484517",
  appId: "1:55961484517:web:402c73fd1f88768325e80c",
  measurementId: "G-9V9CLVQL11"
};

import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";
import { getFirestore, collection, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy } from "firebase/firestore";

// تهيئة Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- إشعارات Toast ---
function showToast(message, type = "success") {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.style.borderLeftColor = type === "success" ? "#10b981" : "#ef4444";
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// --- المودال ---
function showModal(content) {
  const modal = document.getElementById('globalModal');
  document.getElementById('modalContent').innerHTML = content;
  modal.style.display = 'flex';
  modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
}

// --- البيانات الافتراضية ---
const defaultProfile = {
  name: "أحمد المصري",
  description: "مصمم منتجات رقمي | أبتكر تجارب مستقبلية",
  profileImage: "https://randomuser.me/api/portraits/men/32.jpg",
  social: { instagram: "https://instagram.com", twitter: "https://twitter.com", linkedin: "https://linkedin.com" }
};

// تهيئة الملف الشخصي إذا لم يكن موجودًا
async function initProfile() {
  const profileRef = doc(db, "settings", "profile");
  const snap = await getDoc(profileRef);
  if (!snap.exists()) await setDoc(profileRef, defaultProfile);
  return snap.exists() ? snap.data() : defaultProfile;
}

// --- تحميل الصفحة الرئيسية مع Real-time ---
function loadHomePage() {
  if (!document.getElementById('productsGrid')) return;

  // Profile realtime
  const profileRef = doc(db, "settings", "profile");
  onSnapshot(profileRef, (docSnap) => {
    const profile = docSnap.exists() ? docSnap.data() : defaultProfile;
    document.getElementById('profileImage').src = profile.profileImage;
    document.getElementById('profileName').innerText = profile.name;
    document.getElementById('profileDesc').innerText = profile.description;
    const socialDiv = document.getElementById('socialLinks');
    if (socialDiv) {
      socialDiv.innerHTML = '';
      if (profile.social?.instagram) socialDiv.innerHTML += `<a href="${profile.social.instagram}" target="_blank"><i class="fab fa-instagram"></i></a>`;
      if (profile.social?.twitter) socialDiv.innerHTML += `<a href="${profile.social.twitter}" target="_blank"><i class="fab fa-twitter"></i></a>`;
      if (profile.social?.linkedin) socialDiv.innerHTML += `<a href="${profile.social.linkedin}" target="_blank"><i class="fab fa-linkedin"></i></a>`;
    }
  });

  // Products realtime
  const productsQuery = query(collection(db, "products"));
  onSnapshot(productsQuery, (snapshot) => {
    const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    document.getElementById('productCount').innerText = products.length;
    const grid = document.getElementById('productsGrid');
    if (products.length === 0) grid.innerHTML = '<div class="glass-card" style="padding:2rem;">✨ لا توجد منتجات بعد</div>';
    else {
      grid.innerHTML = products.map(p => `
        <div class="product-card glass-card">
          <img class="product-img" src="${p.imageUrl || 'https://picsum.photos/300/200'}" alt="${p.name}">
          <h3>${p.name}</h3>
          <p>${p.description?.substring(0, 80) || ''}</p>
          <div style="display:flex; justify-content:space-between; margin-top:1rem;">
            <span class="badge">$${p.price}</span>
            <button class="btn" onclick="alert('📧 للتواصل: contact@novashowcase.com')"><i class="fas fa-envelope"></i> اتصل</button>
          </div>
        </div>
      `).join('');
    }
    // search filter
    const searchInput = document.getElementById('searchProduct');
    if (searchInput) {
      searchInput.oninput = (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = products.filter(p => p.name.toLowerCase().includes(term));
        grid.innerHTML = filtered.map(p => `...`).join('');
        if (filtered.length === 0) grid.innerHTML = '<div class="glass-card">🔍 لا توجد نتائج</div>';
      };
    }
  });

  // Posts realtime
  const postsQuery = query(collection(db, "posts"), orderBy("timestamp", "desc"));
  onSnapshot(postsQuery, (snapshot) => {
    const posts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    document.getElementById('postCount').innerText = posts.length;
    const feed = document.getElementById('postsFeed');
    if (posts.length === 0) feed.innerHTML = '<div class="glass-card">📢 لا توجد منشورات بعد</div>';
    else {
      feed.innerHTML = posts.map(post => `
        <div class="post-card glass-card">
          ${post.imageUrl ? `<img class="post-img" src="${post.imageUrl}">` : '<div class="post-img" style="background:#334155; display:flex; align-items:center; justify-content:center;"><i class="fas fa-image fa-2x"></i></div>'}
          <div><p>${post.text}</p><small>📅 ${new Date(post.timestamp).toLocaleDateString()}</small></div>
        </div>
      `).join('');
    }
  });
}

// --- لوحة التحكم (مع real-time) ---
function loadAdminDashboard() {
  if (!document.getElementById('adminProfilePreview')) return;

  // Profile preview
  const profileRef = doc(db, "settings", "profile");
  onSnapshot(profileRef, (docSnap) => {
    const profile = docSnap.exists() ? docSnap.data() : defaultProfile;
    document.getElementById('adminProfilePreview').innerHTML = `
      <img src="${profile.profileImage}">
      <h3>${profile.name}</h3>
      <p>${profile.description}</p>
      <button id="editProfileBtn" class="btn btn-sm"><i class="fas fa-edit"></i> تعديل الملف</button>
    `;
    document.getElementById('editProfileBtn')?.addEventListener('click', () => openEditProfileModal(profile));
  });

  // Products management
  onSnapshot(collection(db, "products"), (snapshot) => {
    const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const container = document.getElementById('adminProductsList');
    if (products.length === 0) container.innerHTML = '<div class="glass-card">📦 لا توجد منتجات</div>';
    else {
      container.innerHTML = products.map(p => `
        <div>
          <div><strong>${p.name}</strong> - $${p.price}</div>
          <div>
            <button class="btn btn-sm" onclick='editProductModal("${p.id}", "${p.name.replace(/"/g, '&quot;')}", "${p.price}", "${p.imageUrl || ''}", "${(p.description || '').replace(/"/g, '&quot;')}")'><i class="fas fa-edit"></i></button>
            <button class="btn btn-sm" onclick="deleteProductItem('${p.id}')" style="background:#ef4444;"><i class="fas fa-trash"></i></button>
          </div>
        </div>
      `).join('');
    }
  });

  // Posts management
  onSnapshot(query(collection(db, "posts"), orderBy("timestamp", "desc")), (snapshot) => {
    const posts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const container = document.getElementById('adminPostsList');
    if (posts.length === 0) container.innerHTML = '<div class="glass-card">📝 لا توجد منشورات</div>';
    else {
      container.innerHTML = posts.map(p => `
        <div>
          <p>${p.text.substring(0, 60)}${p.text.length > 60 ? '...' : ''}</p>
          <button class="btn btn-sm" onclick="deletePostItem('${p.id}')" style="background:#ef4444;"><i class="fas fa-trash"></i> حذف</button>
        </div>
      `).join('');
    }
  });

  document.getElementById('addProductBtn').onclick = () => openAddProductModal();
  document.getElementById('addPostBtn').onclick = () => openAddPostModal();
}

// دوال التعديل والحذف (تعريف عام)
window.editProductModal = (id, name, price, img, desc) => {
  showModal(`
    <h2>تعديل المنتج</h2>
    <input id="editName" value="${name}" placeholder="الاسم">
    <input id="editPrice" value="${price}" placeholder="السعر">
    <input id="editImg" value="${img}" placeholder="رابط الصورة">
    <textarea id="editDesc" placeholder="الوصف">${desc}</textarea>
    <button id="updateBtn" class="btn">تحديث</button>
    <button class="btn" onclick="document.getElementById('globalModal').style.display='none'" style="background:#475569;">إلغاء</button>
  `);
  document.getElementById('updateBtn').onclick = async () => {
    await updateDoc(doc(db, "products", id), {
      name: document.getElementById('editName').value,
      price: document.getElementById('editPrice').value,
      imageUrl: document.getElementById('editImg').value,
      description: document.getElementById('editDesc').value
    });
    document.getElementById('globalModal').style.display = 'none';
    showToast("تم تحديث المنتج بنجاح");
  };
};

window.deleteProductItem = async (id) => {
  if (confirm("هل تريد حذف هذا المنتج؟")) {
    await deleteDoc(doc(db, "products", id));
    showToast("تم حذف المنتج");
  }
};
window.deletePostItem = async (id) => {
  if (confirm("هل تريد حذف هذا المنشور؟")) {
    await deleteDoc(doc(db, "posts", id));
    showToast("تم حذف المنشور");
  }
};

function openEditProfileModal(profile) {
  showModal(`
    <h2>تعديل الملف الشخصي</h2>
    <input id="editName" value="${profile.name}" placeholder="الاسم">
    <textarea id="editDesc" placeholder="الوصف">${profile.description}</textarea>
    <input id="editImg" value="${profile.profileImage}" placeholder="رابط الصورة">
    <input id="editInsta" value="${profile.social?.instagram || ''}" placeholder="انستقرام">
    <input id="editTwitter" value="${profile.social?.twitter || ''}" placeholder="تويتر">
    <input id="editLinkedin" value="${profile.social?.linkedin || ''}" placeholder="لينكدإن">
    <button id="saveProfileBtn" class="btn">حفظ</button>
  `);
  document.getElementById('saveProfileBtn').onclick = async () => {
    await setDoc(doc(db, "settings", "profile"), {
      name: document.getElementById('editName').value,
      description: document.getElementById('editDesc').value,
      profileImage: document.getElementById('editImg').value,
      social: {
        instagram: document.getElementById('editInsta').value,
        twitter: document.getElementById('editTwitter').value,
        linkedin: document.getElementById('editLinkedin').value
      }
    }, { merge: true });
    document.getElementById('globalModal').style.display = 'none';
    showToast("تم تحديث الملف الشخصي");
  };
}

function openAddProductModal() {
  showModal(`
    <h2>إضافة منتج جديد</h2>
    <input id="prodName" placeholder="اسم المنتج">
    <input id="prodPrice" placeholder="السعر">
    <input id="prodImg" placeholder="رابط الصورة">
    <textarea id="prodDesc" placeholder="الوصف"></textarea>
    <button id="createBtn" class="btn">إضافة</button>
  `);
  document.getElementById('createBtn').onclick = async () => {
    if (!document.getElementById('prodName').value) return alert("الرجاء إدخال اسم المنتج");
    await addDoc(collection(db, "products"), {
      name: document.getElementById('prodName').value,
      price: document.getElementById('prodPrice').value || "0",
      imageUrl: document.getElementById('prodImg').value || "https://picsum.photos/300/200",
      description: document.getElementById('prodDesc').value
    });
    document.getElementById('globalModal').style.display = 'none';
    showToast("تمت إضافة المنتج");
  };
}

function openAddPostModal() {
  showModal(`
    <h2>منشور جديد</h2>
    <input id="postImg" placeholder="رابط الصورة (اختياري)">
    <textarea id="postText" placeholder="محتوى المنشور" rows="3"></textarea>
    <button id="createPostBtn" class="btn">نشر</button>
  `);
  document.getElementById('createPostBtn').onclick = async () => {
    const text = document.getElementById('postText').value;
    if (!text) return alert("الرجاء كتابة نص المنشور");
    await addDoc(collection(db, "posts"), {
      text: text,
      imageUrl: document.getElementById('postImg').value || null,
      timestamp: Date.now()
    });
    document.getElementById('globalModal').style.display = 'none';
    showToast("تم نشر المنشور");
  };
}

// --- تسجيل الدخول ---
if (window.location.pathname.includes('login.html')) {
  document.getElementById('loginBtn').onclick = async () => {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const loading = document.getElementById('loginLoading');
    loading.style.display = 'block';
    try {
      await signInWithEmailAndPassword(auth, email, password);
      window.location.href = 'admin.html';
    } catch (e) {
      showToast("فشل تسجيل الدخول: تأكد من البيانات", "error");
    } finally {
      loading.style.display = 'none';
    }
  };
}

// --- حماية admin ---
if (window.location.pathname.includes('admin.html')) {
  onAuthStateChanged(auth, (user) => {
    if (!user) window.location.href = 'login.html';
    else loadAdminDashboard();
  });
  document.getElementById('logoutBtn').onclick = async () => {
    await signOut(auth);
    window.location.href = 'login.html';
  };
}

// --- تحميل الصفحة الرئيسية ---
if (window.location.pathname.includes('index.html') || window.location.pathname === '/' || window.location.pathname.endsWith('/')) {
  initProfile();
  loadHomePage();
}

console.log("✅ التطبيق يعمل بشكل احترافي مع real-time");