/* KIMZ Agrimarket: secure farmer catalogue and stock management. */
(() => {
  'use strict';
  const sb = window.kimzSupabase;
  const $ = (id) => document.getElementById(id);
  const money = (v) => 'UGX ' + new Intl.NumberFormat('en-UG').format(Number(v || 0));
  const statusLabel = (v) => String(v || 'draft').replace(/_/g, ' ').toUpperCase();
  let farmerId = null;
  let approved = false;
  let products = [];
  let categories = [];
  const PRODUCT_CATALOGUE = [
    ['Fresh Produce','Matooke'],['Fresh Produce','Cooking bananas'],['Fresh Produce','Sweet potatoes'],['Fresh Produce','Irish potatoes'],['Fresh Produce','Cassava'],['Fresh Produce','Yams'],['Fresh Produce','Arrowroots'],['Fresh Produce','Pumpkin'],['Fresh Produce','Butternut squash'],['Fresh Produce','Carrots'],['Fresh Produce','Cabbage'],['Fresh Produce','Spinach'],['Fresh Produce','Sukuma wiki'],['Fresh Produce','Dodo (amaranth leaves)'],['Fresh Produce','Nakatti'],['Fresh Produce','Eggplant (brinjal)'],['Fresh Produce','Tomatoes'],['Fresh Produce','Onions'],['Fresh Produce','Garlic'],['Fresh Produce','Green pepper'],['Fresh Produce','Hot pepper'],['Fresh Produce','Cucumber'],['Fresh Produce','Okra'],['Fresh Produce','Green beans'],['Fresh Produce','Peas'],['Fresh Produce','Lettuce'],['Fresh Produce','Mushrooms'],['Fresh Produce','Ginger'],['Fresh Produce','Turmeric'],['Fresh Produce','Sugarcane'],
    ['Grains & Cereals','Maize grain'],['Grains & Cereals','Maize flour'],['Grains & Cereals','Beans'],['Grains & Cereals','Soybeans'],['Grains & Cereals','Groundnuts'],['Grains & Cereals','Rice'],['Grains & Cereals','Millet'],['Grains & Cereals','Sorghum'],['Grains & Cereals','Wheat'],['Grains & Cereals','Cowpeas'],['Grains & Cereals','Pigeon peas'],['Grains & Cereals','Green grams'],['Grains & Cereals','Sesame (simsim)'],['Grains & Cereals','Sunflower seed'],['Grains & Cereals','Cowpea grain'],['Grains & Cereals','Popcorn'],
    ['Fruits','Avocado'],['Fruits','Mangoes'],['Fruits','Pineapples'],['Fruits','Jackfruit'],['Fruits','Papaya (pawpaw)'],['Fruits','Watermelon'],['Fruits','Passion fruits'],['Fruits','Oranges'],['Fruits','Lemons'],['Fruits','Limes'],['Fruits','Bananas'],['Fruits','Apple bananas'],['Fruits','Guavas'],['Fruits','Tree tomatoes'],['Fruits','African eggplant fruit'],['Fruits','Coconuts'],['Fruits','Strawberries'],['Fruits','Grapes'],
    ['Livestock','Live cattle'],['Livestock','Beef'],['Livestock','Goats'],['Livestock','Goat meat'],['Livestock','Sheep'],['Livestock','Mutton'],['Livestock','Pigs'],['Livestock','Pork'],['Livestock','Rabbits'],['Livestock','Hides and skins'],
    ['Fish & Seafood','Nile tilapia'],['Fish & Seafood','Nile perch'],['Fish & Seafood','Catfish (mudfish)'],['Fish & Seafood','Silver fish (mukene)'],['Fish & Seafood','Smoked fish'],['Fish & Seafood','Dried fish'],['Fish & Seafood','Fish fingerlings'],['Fish & Seafood','Fresh fish fillets'],
    ['Dairy & Eggs','Fresh milk'],['Dairy & Eggs','Pasteurised milk'],['Dairy & Eggs','Sour milk'],['Dairy & Eggs','Yoghurt'],['Dairy & Eggs','Ghee'],['Dairy & Eggs','Butter'],['Dairy & Eggs','Cheese'],['Dairy & Eggs','Chicken eggs'],['Dairy & Eggs','Duck eggs'],
    ['Poultry','Broiler chickens'],['Poultry','Local chickens'],['Poultry','Layers'],['Poultry','Chicken meat'],['Poultry','Day-old chicks'],['Poultry','Turkey'],['Poultry','Ducks'],['Poultry','Geese'],['Poultry','Guinea fowl'],['Poultry','Quail'],['Poultry','Chicken manure'],
    ['Farm Inputs','Maize seeds'],['Farm Inputs','Bean seeds'],['Farm Inputs','Vegetable seeds'],['Farm Inputs','Fruit seedlings'],['Farm Inputs','Coffee seedlings'],['Farm Inputs','Fertiliser'],['Farm Inputs','Compost manure'],['Farm Inputs','Animal feeds'],['Farm Inputs','Poultry feeds'],['Farm Inputs','Fish feeds'],['Farm Inputs','Farm tools'],['Farm Inputs','Irrigation equipment'],['Farm Inputs','Seedlings and planting materials'],
    ['Processed Foods','Dried beans'],['Processed Foods','Dried maize'],['Processed Foods','Groundnut paste'],['Processed Foods','Roasted groundnuts'],['Processed Foods','Dried fruit'],['Processed Foods','Fruit juice'],['Processed Foods','Coffee beans'],['Processed Foods','Roasted coffee'],['Processed Foods','Tea leaves'],['Processed Foods','Honey'],['Processed Foods','Cassava flour'],['Processed Foods','Millet flour'],['Processed Foods','Sorghum flour'],['Processed Foods','Chilli sauce'],['Processed Foods','Dried vegetables']
  ];
  const categoryType = (slug) => {
    if (/livestock/.test(slug)) return 'livestock';
    if (/fish/.test(slug)) return 'fish';
    if (/dairy/.test(slug)) return 'dairy';
    if (/poultry/.test(slug)) return 'poultry';
    if (/input/.test(slug)) return 'inputs';
    if (/processed/.test(slug)) return 'processed';
    return 'produce';
  };
  function notice(message, good = false) {
    let box = $('farmerProductNotice');
    if (!box) {
      box = document.createElement('div'); box.id = 'farmerProductNotice';
      box.style.cssText = 'margin:12px 0;padding:12px 15px;border-radius:10px;font-size:12px;line-height:1.6';
      $('productFormPanel')?.prepend(box);
    }
    box.style.background = good ? '#edf8f0' : '#fff5e8';
    box.style.color = good ? '#205b35' : '#79511b';
    box.textContent = message;
  }
  function safeCell(tr, value) { const td = document.createElement('td'); td.textContent = value == null || value === '' ? '—' : String(value); tr.appendChild(td); return td; }
  function imageFiles() { return Array.from($('newProductImages')?.files || []); }
  function validImages(files) {
    if (files.length > 5) return 'Choose no more than five images.';
    const allowed = ['image/jpeg','image/png','image/webp'];
    if (files.some(file => !allowed.includes(file.type))) return 'Only JPEG, PNG and WebP images are accepted.';
    if (files.some(file => file.size > 5 * 1024 * 1024)) return 'Each image must be 5 MB or smaller.';
    return '';
  }
  function previewImages() {
    const wrap = $('productImagePreview'); if (!wrap) return; wrap.replaceChildren();
    imageFiles().forEach(file => { const img = document.createElement('img'); img.alt = file.name; img.style.cssText = 'width:78px;height:68px;object-fit:cover;border-radius:8px;border:1px solid #ddd'; img.src = URL.createObjectURL(file); wrap.appendChild(img); });
  }
  async function uploadProductImages(productId, files, productName) {
    const uploaded = [];
    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const path = farmerId + '/' + productId + '/' + crypto.randomUUID() + '.' + ext;
      const { error: uploadError } = await sb.storage.from('product-images').upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });
      if (uploadError) {
        if (uploaded.length) await sb.storage.from('product-images').remove(uploaded.map(item => item.path));
        if (uploaded.length) await sb.from('product_images').delete().in('id', uploaded.map(item => item.id));
        throw new Error('Image upload failed: ' + uploadError.message);
      }
      const { data: row, error: rowError } = await sb.from('product_images').insert({ product_id: productId, storage_path: path, alt_text: productName + ' product photograph ' + (index + 1), sort_order: index }).select('id').single();
      if (rowError) {
        await sb.storage.from('product-images').remove([path]);
        if (uploaded.length) { await sb.storage.from('product-images').remove(uploaded.map(item => item.path)); await sb.from('product_images').delete().in('id', uploaded.map(item => item.id)); }
        throw new Error('Image record could not be saved: ' + rowError.message);
      }
      uploaded.push({ path, id: row.id });
    }
  }
  function render() {
    const body = $('productRows');
    if (body) {
      body.replaceChildren();
      products.forEach((p) => {
        const tr = document.createElement('tr');
        safeCell(tr, p.name); safeCell(tr, categories.find(c => c.id === p.category_id)?.name || '—');
        safeCell(tr, money(p.price) + ' / ' + p.unit); safeCell(tr, p.stock_quantity + ' ' + p.unit);
        const st = safeCell(tr, statusLabel(p.status)); st.style.fontWeight = '700';
        const action = document.createElement('td');
        if (['draft', 'rejected'].includes(p.status)) {
          const del = document.createElement('button'); del.type = 'button'; del.className = 'action'; del.textContent = 'Delete';
          del.addEventListener('click', () => deleteProduct(p)); action.appendChild(del);
        } else action.textContent = '—';
        tr.appendChild(action); body.appendChild(tr);
      });
    }
    if ($('productEmpty')) $('productEmpty').style.display = products.length ? 'none' : 'block';
    if ($('productCount')) $('productCount').textContent = products.length;
    if ($('stockCount')) $('stockCount').textContent = products.reduce((n,p) => n + Number(p.stock_quantity || 0), 0).toLocaleString('en-UG');
    if ($('inventoryProducts')) $('inventoryProducts').textContent = products.length;
    if ($('inventoryUnits')) $('inventoryUnits').textContent = products.reduce((n,p) => n + Number(p.stock_quantity || 0), 0).toLocaleString('en-UG');
    if ($('lowStock')) $('lowStock').textContent = products.filter(p => Number(p.stock_quantity) > 0 && Number(p.stock_quantity) <= 10).length;
    if ($('outStock')) $('outStock').textContent = products.filter(p => Number(p.stock_quantity) <= 0).length;
    const inventory = $('inventoryRows');
    if (inventory) {
      inventory.replaceChildren();
      products.forEach(p => {
        const tr = document.createElement('tr'); safeCell(tr, p.name); safeCell(tr, p.stock_quantity); safeCell(tr, p.unit);
        const level = Number(p.stock_quantity) <= 0 ? 'OUT OF STOCK' : Number(p.stock_quantity) <= 10 ? 'LOW STOCK' : 'AVAILABLE';
        safeCell(tr, level);
        const action = document.createElement('td');
        const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'action'; btn.textContent = 'Update stock';
        btn.disabled = !approved; btn.addEventListener('click', () => updateStock(p)); action.appendChild(btn); tr.appendChild(action); inventory.appendChild(tr);
      });
    }
  }
  async function refresh() {
    const { data, error } = await sb.from('products').select('id,farmer_id,category_id,name,slug,description,product_type,unit,price,stock_quantity,minimum_order_quantity,region,district,status,created_at').eq('farmer_id', farmerId).order('created_at', { ascending: false });
    if (error) { notice('Could not refresh products: ' + error.message); return; }
    products = data || []; render();
  }
  async function deleteProduct(p) {
    if (!approved || !confirm('Delete this ' + p.name + ' listing? This cannot be undone.')) return;
    const { error } = await sb.from('products').delete().eq('id', p.id).eq('farmer_id', farmerId);
    if (error) { notice('Product could not be deleted: ' + error.message); return; }
    notice('Product deleted.', true); await refresh();
  }
  async function updateStock(p) {
    if (!approved) return;
    const raw = prompt('Enter the new stock quantity for ' + p.name + ':', String(p.stock_quantity));
    if (raw === null) return;
    const quantity = Number(raw);
    if (!Number.isFinite(quantity) || quantity < 0 || raw.trim() === '') { notice('Enter a valid quantity of zero or more.'); return; }
    const patch = { stock_quantity: quantity, status: quantity === 0 ? 'out_of_stock' : (p.status === 'out_of_stock' ? 'pending_review' : p.status), updated_at: new Date().toISOString() };
    const { error } = await sb.from('products').update(patch).eq('id', p.id).eq('farmer_id', farmerId);
    if (error) { notice('Stock update failed: ' + error.message); return; }
    notice('Stock updated successfully.', true); await refresh();
  }
  async function submitProduct(event) {
    event.preventDefault(); event.stopImmediatePropagation();
    const form = event.currentTarget;
    if (!approved) { notice('Your farmer account must be approved before you can publish products. Complete verification and wait for KIMZ review.'); return; }
    const name = $('newProductName').value.trim();
    const price = Number($('newProductPrice').value);
    const stock = Number($('newProductStock').value);
    const category = categories.find(c => c.id === $('newProductCategory').value);
    if (!name || !category || !Number.isFinite(price) || price <= 0 || !Number.isFinite(stock) || stock < 0) { notice('Check the product name, category, price and stock quantity.'); return; }
    const files = imageFiles();
    const imageError = validImages(files);
    if (imageError) { notice(imageError); return; }
    const district = $('newProductLocation').value.trim() || null;
    const slugBase = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 55) || 'product';
    const slug = slugBase + '-' + crypto.randomUUID().slice(0, 8);
    const button = form.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = 'Saving securely…'; }
    const payload = {
      farmer_id: farmerId, category_id: category.id, name, slug,
      description: $('newProductDescription').value.trim() || null,
      product_type: categoryType(category.slug), unit: $('newProductUnit').value,
      price, currency: 'UGX', stock_quantity: stock, minimum_order_quantity: 1,
      district, status: 'pending_review'
    };
    const { data: created, error } = await sb.from('products').insert(payload).select('id').single();
    if (error) { if (button) { button.disabled = false; button.textContent = 'Save Listing'; } notice('Could not save product: ' + error.message); return; }
    try {
      if (files.length) { if (button) button.textContent = 'Uploading photographs…'; await uploadProductImages(created.id, files, name); }
    } catch (uploadError) {
      if (button) { button.disabled = false; button.textContent = 'Save Listing'; }
      notice('Your product listing was saved as pending review, but its photographs were not fully uploaded. ' + uploadError.message + ' You can delete this draft and submit again.');
      await refresh(); return;
    }
    if (button) { button.disabled = false; button.textContent = 'Save Listing'; }
    form.reset(); $('productImagePreview')?.replaceChildren(); $('productFormPanel').style.display = 'none';
    notice('Your product and photographs have been submitted to KIMZ for review. It will appear in the marketplace only after approval.', true);
    await refresh();
  }

  async function saveFarmProfile(event) {
    event.preventDefault(); event.stopImmediatePropagation();
    const button=event.currentTarget.querySelector('button[type="submit"]');
    if(button){button.disabled=true;button.textContent='Saving profile…';}
    const displayName=$('legalName')?.value.trim()||'';
    const phone=$('verifyPhone')?.value.trim()||$('farmPhone')?.value.trim()||'';
    const farmName=$('farmName')?.value.trim()||$('farmName')?.value||'';
    const district=$('farmDistrict')?.value.trim()||$('verifyDistrict')?.value.trim()||'';
    const description=$('farmAbout')?.value.trim()||$('farmDescription')?.value.trim()||'';
    const farmerType=$('farmActivity')?.value||$('farmerType')?.value||null;
    const yearsExperience=$('experience')?.value||null;
    if(!farmName||!district||!phone){notice('Enter your farm name, district and contact phone before saving.');if(button){button.disabled=false;button.textContent='Save Farm Profile';}return;}
    const {error:profileError}=await sb.from('profiles').update({display_name:displayName||farmName,phone,updated_at:new Date().toISOString()}).eq('id',farmerId);
    if(profileError){notice('Personal details could not be saved: '+profileError.message);if(button){button.disabled=false;button.textContent='Save Farm Profile';}return;}
    const payload={farmer_id:farmerId,farm_name:farmName,description,region:$('farmRegion')?.value.trim()||null,district,contact_phone:phone,farmer_type:farmerType,years_experience:yearsExperience,updated_at:new Date().toISOString()};
    const {error}=await sb.from('farmer_profiles').upsert(payload,{onConflict:'farmer_id'});
    if(error){notice('Farm profile could not be saved: '+error.message);if(button){button.disabled=false;button.textContent='Save Farm Profile';}return;}
    notice('Farm profile saved securely. Verification status remains controlled by KIMZ administrators.',true);
    if(button){button.disabled=false;button.textContent='Save Farm Profile';}
  }

  async function loadFarmerDocuments() {
    const box=$('farmerDocumentStatus'); if(!box)return;
    const {data,error}=await sb.from('farmer_documents').select('id,document_type,status,created_at').eq('farmer_id',farmerId).order('created_at',{ascending:false});
    if(error){box.textContent='Document status unavailable: '+error.message;return;}
    if(!data?.length){box.textContent='No documents submitted yet.';return;}
    box.replaceChildren();
    data.forEach(d=>{const p=document.createElement('p');p.textContent=d.document_type.replace(/_/g,' ')+' — '+d.status.toUpperCase()+' — '+new Date(d.created_at).toLocaleDateString('en-UG');box.appendChild(p);});
  }
  async function uploadVerificationDocuments() {
    const items=[
      ['farmerIdentityDocument','national_id'],
      ['farmerBusinessDocument','business_registration'],
      ['farmerFarmEvidence','land_or_lease_evidence']
    ];
    for(const [inputId,type] of items){
      const file=$(inputId)?.files?.[0]; if(!file)continue;
      const allowed=['application/pdf','image/jpeg','image/png','image/webp'];
      if(!allowed.includes(file.type)||file.size>10*1024*1024)throw new Error('Each verification document must be PDF, JPG, PNG or WEBP and no larger than 10 MB.');
      const ext=(file.name.split('.').pop()||'file').toLowerCase().replace(/[^a-z0-9]/g,'');
      const path=farmerId+'/'+crypto.randomUUID()+'.'+ext;
      const {error:uploadError}=await sb.storage.from('farmer-documents').upload(path,file,{upsert:false,contentType:file.type});
      if(uploadError)throw new Error('Document upload failed: '+uploadError.message);
      const {error:recordError}=await sb.from('farmer_documents').insert({farmer_id:farmerId,document_type:type,storage_path:path,status:'pending'});
      if(recordError){await sb.storage.from('farmer-documents').remove([path]);throw new Error('Document record could not be saved: '+recordError.message);}
      $(inputId).value='';
    }
    await loadFarmerDocuments();
  }

  async function submitVerification(event) {
    event.preventDefault(); event.stopImmediatePropagation();
    const form=event.currentTarget;
    const profileForm=$('farmForm');
    if(profileForm){const {error}=await sb.from('profiles').update({display_name:$('legalName')?.value.trim()||$('farmName')?.value.trim()||null,phone:$('verifyPhone')?.value.trim()||null,updated_at:new Date().toISOString()}).eq('id',farmerId);if(error){notice('Contact details could not be saved: '+error.message);return;}}
    const payload={farmer_id:farmerId,farm_name:$('verificationFarmName')?.value.trim()||$('farmName')?.value.trim()||'Farm application',description:$('farmDescription')?.value.trim()||'',region:$('farmRegion')?.value.trim()||null,district:$('verifyDistrict')?.value.trim()||$('farmDistrict')?.value.trim()||null,contact_phone:$('verifyPhone')?.value.trim()||null,farmer_type:$('farmerType')?.value||null,years_experience:$('experience')?.value||null,updated_at:new Date().toISOString()};
    if(!payload.farm_name||!payload.district||!payload.contact_phone){notice('Complete farm name, district and phone number.');return;}
    const {error}=await sb.from('farmer_profiles').upsert(payload,{onConflict:'farmer_id'});
    if(error){notice('Verification application could not be submitted: '+error.message);return;}
    try{await uploadVerificationDocuments();}catch(uploadError){notice('Your application details were saved, but a document could not be uploaded: '+uploadError.message);return;}
    notice('Your farmer application and documents have been submitted privately. KIMZ must review and approve the application before you can sell.',true);
    await refresh();
  }
  function bindFarmForms() {
    const farmForm=$('farmForm'); if(farmForm&&!farmForm.dataset.kimzBound){farmForm.dataset.kimzBound='1';farmForm.addEventListener('submit',saveFarmProfile,true);}
    const verifyForm=$('verificationForm'); if(verifyForm&&!verifyForm.dataset.kimzBound){verifyForm.dataset.kimzBound='1';verifyForm.addEventListener('submit',submitVerification,true);}
  }

  window.initKimzFarmerProducts = async function(user, farmerProfile) {
    if (!sb || !user) return;
    farmerId = user.id; approved = farmerProfile?.verification_status === 'approved';
    bindFarmForms();
    await loadFarmerDocuments();
    const {data: savedFarm}=await sb.from('farmer_profiles').select('farm_name,description,region,district,contact_phone,farmer_type,years_experience').eq('farmer_id',farmerId).maybeSingle();
    if(savedFarm){
      if($('farmName'))$('farmName').value=savedFarm.farm_name||'';
      if($('farmDistrict'))$('farmDistrict').value=savedFarm.district||'';
      if($('farmAbout'))$('farmAbout').value=savedFarm.description||'';
      if($('farmRegion'))$('farmRegion').value=savedFarm.region||'';
      if($('farmPhone'))$('farmPhone').value=savedFarm.contact_phone||'';
      if($('verifyPhone'))$('verifyPhone').value=savedFarm.contact_phone||'';
      if($('verifyDistrict'))$('verifyDistrict').value=savedFarm.district||'';
    }
    const [{ data: cats, error: catError }, { data: rows, error: productError }] = await Promise.all([
      sb.from('categories').select('id,name,slug').eq('is_active', true).order('sort_order'),
      sb.from('products').select('id,farmer_id,category_id,name,slug,description,product_type,unit,price,stock_quantity,minimum_order_quantity,region,district,status,created_at').eq('farmer_id', farmerId).order('created_at', { ascending: false })
    ]);
    if (catError) notice('Product categories could not be loaded: ' + catError.message);
    if (productError) notice('Your product list could not be loaded: ' + productError.message);
    categories = cats || []; products = rows || [];
    const catalogueList = $('kimzProductCatalogue');
    if (catalogueList) {
      catalogueList.replaceChildren();
      PRODUCT_CATALOGUE.forEach(([group, name]) => {
        const option = document.createElement('option');
        option.value = name;
        option.label = group;
        catalogueList.appendChild(option);
      });
    }
    const productNameInput = $('newProductName');
    productNameInput?.addEventListener('change', () => {
      const chosen = PRODUCT_CATALOGUE.find(([, name]) => name.toLowerCase() === productNameInput.value.trim().toLowerCase());
      if (!chosen) return;
      const categoryName = chosen[0] === 'Fruits' ? 'Fresh Produce' : chosen[0];
      const category = categories.find(c => c.name.toLowerCase() === categoryName.toLowerCase());
      if (category && $('newProductCategory')) $('newProductCategory').value = category.id;
    });
    const select = $('newProductCategory');
    if (select && categories.length) {
      select.replaceChildren();
      categories.forEach(c => { const option = document.createElement('option'); option.value = c.id; option.textContent = c.name; select.appendChild(option); });
    }
    $('newProductImages')?.addEventListener('change', previewImages);
    const form = $('productForm');
    if (form && !form.dataset.kimzLive) { form.dataset.kimzLive = '1'; form.addEventListener('submit', submitProduct, true); }
    const addButton = document.querySelector('#products .section-heading button');
    if (addButton) addButton.disabled = !approved;
    const noticeBox = document.querySelector('#products .notice');
    if (noticeBox && !approved) noticeBox.textContent = 'Your farmer verification is ' + String(farmerProfile?.verification_status || 'pending').replace(/_/g, ' ') + '. Product publishing and stock changes unlock after KIMZ approves your farmer account.';
    render();
  };
})();
