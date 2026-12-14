-- Tạo bằng: npm run recipes-sql. Không sửa tay; sửa tab Gói 7 rồi tải CSV và chạy lại.
-- Chạy sau foods.sql. Dán vào SQL Editor của Supabase (dev trước, rồi prod).
begin;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Cơm trứng chiên cà chua' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Cơm trứng chiên cà chua'; end if;
  select id into rid from public.recipes where ten = 'Cơm trứng chiên cà chua' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'trung', 15, array['Cà chua cắt múi, xào mềm', 'Đổ trứng đã đánh vào, đảo đến khi chín hẳn', 'Rắc hành lá, ăn với cơm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'trung', so_phut = 15, cac_buoc = array['Cà chua cắt múi, xào mềm', 'Đổ trứng đã đánh vào, đảo đến khi chín hẳn', 'Rắc hành lá, ăn với cơm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Trứng gà', 2::numeric), ('Cà chua', 1::numeric), ('Hành lá', 0::numeric), ('Cơm trắng', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Cơm trứng chiên cà chua'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Thịt kho trứng mini' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Thịt kho trứng mini'; end if;
  select id into rid from public.recipes where ten = 'Thịt kho trứng mini' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'heo', 40, array['Luộc trứng 10 phút, bóc vỏ', 'Thịt cắt miếng, xào săn với hành tỏi', 'Thêm nước mắm, chút nước và trứng, kho lửa nhỏ 25 phút cho thịt nấu chín hẳn', 'Ăn với cơm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'heo', so_phut = 40, cac_buoc = array['Luộc trứng 10 phút, bóc vỏ', 'Thịt cắt miếng, xào săn với hành tỏi', 'Thêm nước mắm, chút nước và trứng, kho lửa nhỏ 25 phút cho thịt nấu chín hẳn', 'Ăn với cơm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Thịt ba rọi', 1::numeric), ('Trứng gà', 2::numeric), ('Hành tỏi', 0::numeric), ('Nước mắm', 0::numeric), ('Cơm trắng', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 5 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Thịt kho trứng mini'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Rau muống xào tỏi' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Rau muống xào tỏi'; end if;
  select id into rid from public.recipes where ten = 'Rau muống xào tỏi' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'chay', 10, array['Rau muống nhặt, rửa sạch', 'Phi tỏi với dầu, cho rau vào xào lửa lớn 2–3 phút', 'Nêm nước mắm, ăn với cơm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'chay', so_phut = 10, cac_buoc = array['Rau muống nhặt, rửa sạch', 'Phi tỏi với dầu, cho rau vào xào lửa lớn 2–3 phút', 'Nêm nước mắm, ăn với cơm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Rau muống', 1::numeric), ('Hành tỏi', 0::numeric), ('Dầu ăn', 0::numeric), ('Nước mắm', 0::numeric), ('Cơm trắng', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 5 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Rau muống xào tỏi'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Đậu hũ sốt cà chua' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Đậu hũ sốt cà chua'; end if;
  select id into rid from public.recipes where ten = 'Đậu hũ sốt cà chua' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'chay', 20, array['Đậu hũ cắt miếng, chiên vàng', 'Phi hành tỏi, xào cà chua thành sốt', 'Cho đậu vào rim 3 phút, rắc hành lá', 'Ăn với cơm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'chay', so_phut = 20, cac_buoc = array['Đậu hũ cắt miếng, chiên vàng', 'Phi hành tỏi, xào cà chua thành sốt', 'Cho đậu vào rim 3 phút, rắc hành lá', 'Ăn với cơm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Đậu hũ trắng', 1::numeric), ('Cà chua', 2::numeric), ('Hành lá', 0::numeric), ('Hành tỏi', 0::numeric), ('Cơm trắng', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 5 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Đậu hũ sốt cà chua'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Canh cà chua trứng' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Canh cà chua trứng'; end if;
  select id into rid from public.recipes where ten = 'Canh cà chua trứng' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'trung', 15, array['Cà chua cắt múi, xào sơ rồi thêm 400 ml nước', 'Nước sôi thì rưới trứng đã đánh, khuấy nhẹ cho chín hẳn', 'Nêm nhẹ, rắc hành lá, ăn với cơm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'trung', so_phut = 15, cac_buoc = array['Cà chua cắt múi, xào sơ rồi thêm 400 ml nước', 'Nước sôi thì rưới trứng đã đánh, khuấy nhẹ cho chín hẳn', 'Nêm nhẹ, rắc hành lá, ăn với cơm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Cà chua', 1::numeric), ('Trứng gà', 1::numeric), ('Hành lá', 0::numeric), ('Cơm trắng', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Canh cà chua trứng'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Mì gói trứng cải' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Mì gói trứng cải'; end if;
  select id into rid from public.recipes where ten = 'Mì gói trứng cải' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'trung', 10, array['Đun 400 ml nước sôi, cho cải ngọt vào trước', 'Cho mì và gói gia vị, nấu 2 phút', 'Đập trứng vào, đun thêm 1 phút cho chín hẳn, rắc hành lá']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'trung', so_phut = 10, cac_buoc = array['Đun 400 ml nước sôi, cho cải ngọt vào trước', 'Cho mì và gói gia vị, nấu 2 phút', 'Đập trứng vào, đun thêm 1 phút cho chín hẳn, rắc hành lá']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Mì gói', 1::numeric), ('Trứng gà', 1::numeric), ('Cải ngọt', 1::numeric), ('Hành lá', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Mì gói trứng cải'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Bánh mì ốp la' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Bánh mì ốp la'; end if;
  select id into rid from public.recipes where ten = 'Bánh mì ốp la' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'trung', 10, array['Chiên trứng ốp la đến khi lòng trắng chín hẳn', 'Dưa leo cắt lát', 'Kẹp trứng và dưa leo vào bánh mì']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'trung', so_phut = 10, cac_buoc = array['Chiên trứng ốp la đến khi lòng trắng chín hẳn', 'Dưa leo cắt lát', 'Kẹp trứng và dưa leo vào bánh mì']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Bánh mì không', 1::numeric), ('Trứng gà', 2::numeric), ('Dưa leo', 1::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 3 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Bánh mì ốp la'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Cơm chiên trứng hành' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Cơm chiên trứng hành'; end if;
  select id into rid from public.recipes where ten = 'Cơm chiên trứng hành' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'trung', 15, array['Phi hành tỏi với chút dầu', 'Cho cơm nguội vào đảo tơi 3 phút', 'Đổ trứng đã đánh vào, đảo đến khi chín hẳn', 'Nêm nhẹ, rắc hành lá']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'trung', so_phut = 15, cac_buoc = array['Phi hành tỏi với chút dầu', 'Cho cơm nguội vào đảo tơi 3 phút', 'Đổ trứng đã đánh vào, đảo đến khi chín hẳn', 'Nêm nhẹ, rắc hành lá']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Cơm trắng', 0::numeric), ('Trứng gà', 2::numeric), ('Hành lá', 0::numeric), ('Hành tỏi', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Cơm chiên trứng hành'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Gà xào sả ớt' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Gà xào sả ớt'; end if;
  select id into rid from public.recipes where ten = 'Gà xào sả ớt' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ga', 25, array['Gà cắt miếng, ướp sả ớt, hành tỏi 10 phút', 'Xào lửa lớn 8–10 phút cho gà nấu chín hẳn', 'Ăn với cơm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ga', so_phut = 25, cac_buoc = array['Gà cắt miếng, ướp sả ớt, hành tỏi 10 phút', 'Xào lửa lớn 8–10 phút cho gà nấu chín hẳn', 'Ăn với cơm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Đùi gà bỏ da', 1.5::numeric), ('Sả ớt', 0::numeric), ('Hành tỏi', 0::numeric), ('Cơm trắng', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Gà xào sả ớt'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Cá basa kho tiêu' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Cá basa kho tiêu'; end if;
  select id into rid from public.recipes where ten = 'Cá basa kho tiêu' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ca', 30, array['Cá cắt khúc, ướp nước mắm, tiêu, hành tỏi 10 phút', 'Kho lửa nhỏ với chút nước 15 phút cho cá nấu chín hẳn', 'Rắc thêm tiêu, ăn với cơm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ca', so_phut = 30, cac_buoc = array['Cá cắt khúc, ướp nước mắm, tiêu, hành tỏi 10 phút', 'Kho lửa nhỏ với chút nước 15 phút cho cá nấu chín hẳn', 'Rắc thêm tiêu, ăn với cơm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Cá basa phi lê', 1.5::numeric), ('Hành tỏi', 0::numeric), ('Cơm trắng', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 3 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Cá basa kho tiêu'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Trứng hấp thịt xay' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Trứng hấp thịt xay'; end if;
  select id into rid from public.recipes where ten = 'Trứng hấp thịt xay' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'trung', 25, array['Đánh trứng với thịt xay, hành lá, nêm nhẹ', 'Hấp cách thủy 15–20 phút cho thịt nấu chín hẳn', 'Ăn với cơm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'trung', so_phut = 25, cac_buoc = array['Đánh trứng với thịt xay, hành lá, nêm nhẹ', 'Hấp cách thủy 15–20 phút cho thịt nấu chín hẳn', 'Ăn với cơm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Trứng gà', 2::numeric), ('Thịt heo xay', 1::numeric), ('Hành lá', 0::numeric), ('Cơm trắng', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Trứng hấp thịt xay'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Canh cải ngọt thịt bằm' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Canh cải ngọt thịt bằm'; end if;
  select id into rid from public.recipes where ten = 'Canh cải ngọt thịt bằm' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'heo', 20, array['Phi hành tỏi, xào thịt bằm cho săn', 'Thêm 500 ml nước, đun sôi 5 phút cho thịt nấu chín hẳn', 'Cho cải ngọt vào, sôi lại thì tắt bếp', 'Ăn với cơm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'heo', so_phut = 20, cac_buoc = array['Phi hành tỏi, xào thịt bằm cho săn', 'Thêm 500 ml nước, đun sôi 5 phút cho thịt nấu chín hẳn', 'Cho cải ngọt vào, sôi lại thì tắt bếp', 'Ăn với cơm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Cải ngọt', 1::numeric), ('Thịt heo xay', 0.5::numeric), ('Hành tỏi', 0::numeric), ('Cơm trắng', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Canh cải ngọt thịt bằm'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Bún cà chua trứng' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Bún cà chua trứng'; end if;
  select id into rid from public.recipes where ten = 'Bún cà chua trứng' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'trung', 25, array['Đậu hũ cắt miếng, chiên vàng', 'Phi hành tỏi, xào cà chua rồi thêm 500 ml nước', 'Nước sôi thì cho đậu, rưới trứng đã đánh, nấu cho chín hẳn', 'Chan lên bún, rắc hành lá']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'trung', so_phut = 25, cac_buoc = array['Đậu hũ cắt miếng, chiên vàng', 'Phi hành tỏi, xào cà chua rồi thêm 500 ml nước', 'Nước sôi thì cho đậu, rưới trứng đã đánh, nấu cho chín hẳn', 'Chan lên bún, rắc hành lá']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Bún tươi', 1::numeric), ('Cà chua', 2::numeric), ('Trứng gà', 1::numeric), ('Đậu hũ trắng', 0.5::numeric), ('Hành lá', 0::numeric), ('Hành tỏi', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 6 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Bún cà chua trứng'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Thịt ba rọi xào cải ngọt' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Thịt ba rọi xào cải ngọt'; end if;
  select id into rid from public.recipes where ten = 'Thịt ba rọi xào cải ngọt' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'heo', 20, array['Thịt thái mỏng, xào với hành tỏi đến khi nấu chín hẳn', 'Cho cải ngọt vào xào lửa lớn 2–3 phút', 'Nêm nước mắm, ăn với cơm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'heo', so_phut = 20, cac_buoc = array['Thịt thái mỏng, xào với hành tỏi đến khi nấu chín hẳn', 'Cho cải ngọt vào xào lửa lớn 2–3 phút', 'Nêm nước mắm, ăn với cơm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Thịt ba rọi', 1::numeric), ('Cải ngọt', 1::numeric), ('Hành tỏi', 0::numeric), ('Nước mắm', 0::numeric), ('Dầu ăn', 0::numeric), ('Cơm trắng', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 6 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Thịt ba rọi xào cải ngọt'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Dưa leo trộn trứng luộc' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Dưa leo trộn trứng luộc'; end if;
  select id into rid from public.recipes where ten = 'Dưa leo trộn trứng luộc' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'trung', 15, array['Luộc trứng 10 phút, bóc vỏ, cắt múi', 'Dưa leo cắt lát', 'Pha nước mắm tỏi, trộn đều']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'trung', so_phut = 15, cac_buoc = array['Luộc trứng 10 phút, bóc vỏ, cắt múi', 'Dưa leo cắt lát', 'Pha nước mắm tỏi, trộn đều']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Dưa leo', 1::numeric), ('Trứng gà', 2::numeric), ('Hành tỏi', 0::numeric), ('Nước mắm', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Dưa leo trộn trứng luộc'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Gà luộc xé rau muống luộc' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Gà luộc xé rau muống luộc'; end if;
  select id into rid from public.recipes where ten = 'Gà luộc xé rau muống luộc' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ga', 35, array['Luộc gà 20–25 phút cho nấu chín hẳn, để nguội rồi xé', 'Luộc rau muống trong nước luộc gà', 'Chấm nước mắm, ăn với cơm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ga', so_phut = 35, cac_buoc = array['Luộc gà 20–25 phút cho nấu chín hẳn, để nguội rồi xé', 'Luộc rau muống trong nước luộc gà', 'Chấm nước mắm, ăn với cơm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Đùi gà bỏ da', 1.5::numeric), ('Rau muống', 1::numeric), ('Nước mắm', 0::numeric), ('Cơm trắng', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Gà luộc xé rau muống luộc'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Miến trộn Japchae bò' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Miến trộn Japchae bò'; end if;
  select id into rid from public.recipes where ten = 'Miến trộn Japchae bò' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'bo', 30, array['Trụng miến mềm, để ráo', 'Xào bò đến khi nấu chín hẳn, để riêng', 'Xào cà rốt, hành tây, nấm, rau bina', 'Trộn tất cả với nước tương']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'bo', so_phut = 30, cac_buoc = array['Trụng miến mềm, để ráo', 'Xào bò đến khi nấu chín hẳn, để riêng', 'Xào cà rốt, hành tây, nấm, rau bina', 'Trộn tất cả với nước tương']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Miến Hàn Quốc', 0.7::numeric), ('Thịt bò', 0.8::numeric), ('Cà rốt', 0.3::numeric), ('Rau bina', 0.5::numeric), ('Nấm', 0.5::numeric), ('Hành tây', 0.3::numeric), ('Nước tương', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 7 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Miến trộn Japchae bò'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Cơm chiên kimchi trứng' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Cơm chiên kimchi trứng'; end if;
  select id into rid from public.recipes where ten = 'Cơm chiên kimchi trứng' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'trung', 15, array['Thịt thái nhỏ, xào với hành tây đến khi nấu chín hẳn', 'Cho kim chi và cơm nguội vào đảo 3 phút', 'Ăn kèm trứng ốp la chín hẳn']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'trung', so_phut = 15, cac_buoc = array['Thịt thái nhỏ, xào với hành tây đến khi nấu chín hẳn', 'Cho kim chi và cơm nguội vào đảo 3 phút', 'Ăn kèm trứng ốp la chín hẳn']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Cơm trắng', 0::numeric), ('Kim chi', 0.8::numeric), ('Trứng gà', 1::numeric), ('Thịt heo', 0.5::numeric), ('Hành tây', 0.3::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 5 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Cơm chiên kimchi trứng'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Cơm gà sốt teriyaki' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Cơm gà sốt teriyaki'; end if;
  select id into rid from public.recipes where ten = 'Cơm gà sốt teriyaki' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ga', 30, array['Nấu cơm', 'Áp chảo gà mỗi mặt 5–6 phút cho nấu chín hẳn', 'Cho nước tương và mật ong vào rim đến khi sệt', 'Luộc bông cải và cà rốt, ăn kèm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ga', so_phut = 30, cac_buoc = array['Nấu cơm', 'Áp chảo gà mỗi mặt 5–6 phút cho nấu chín hẳn', 'Cho nước tương và mật ong vào rim đến khi sệt', 'Luộc bông cải và cà rốt, ăn kèm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Ức gà', 1.5::numeric), ('Gạo', 0::numeric), ('Bông cải xanh', 0.8::numeric), ('Cà rốt', 0.3::numeric), ('Nước tương', 0::numeric), ('Mật ong', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 6 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Cơm gà sốt teriyaki'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Trứng cuộn Tamagoyaki' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Trứng cuộn Tamagoyaki'; end if;
  select id into rid from public.recipes where ten = 'Trứng cuộn Tamagoyaki' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'trung', 15, array['Đánh trứng với chút sữa và đường', 'Đổ từng lớp mỏng vào chảo lửa nhỏ, cuộn lại', 'Lặp lại đến hết trứng, chiên cho chín hẳn rồi cắt khoanh']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'trung', so_phut = 15, cac_buoc = array['Đánh trứng với chút sữa và đường', 'Đổ từng lớp mỏng vào chảo lửa nhỏ, cuộn lại', 'Lặp lại đến hết trứng, chiên cho chín hẳn rồi cắt khoanh']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Trứng gà', 3::numeric), ('Sữa tươi không đường', 0.1::numeric), ('Đường', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 3 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Trứng cuộn Tamagoyaki'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Cá hồi áp chảo ăn kèm cơm' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Cá hồi áp chảo ăn kèm cơm'; end if;
  select id into rid from public.recipes where ten = 'Cá hồi áp chảo ăn kèm cơm' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ca', 25, array['Nấu cơm', 'Cá hồi ướp muối tiêu, áp chảo mặt da 4 phút, lật 3 phút cho nấu chín hẳn', 'Luộc bông cải và cà rốt, ăn kèm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ca', so_phut = 25, cac_buoc = array['Nấu cơm', 'Cá hồi ướp muối tiêu, áp chảo mặt da 4 phút, lật 3 phút cho nấu chín hẳn', 'Luộc bông cải và cà rốt, ăn kèm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Cá hồi', 1.5::numeric), ('Gạo', 0::numeric), ('Bông cải xanh', 0.8::numeric), ('Cà rốt', 0.3::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Cá hồi áp chảo ăn kèm cơm'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Gyoza nhân thịt heo' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Gyoza nhân thịt heo'; end if;
  select id into rid from public.recipes where ten = 'Gyoza nhân thịt heo' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'heo', 45, array['Nhào bột mì với nước, cán thành vỏ mỏng', 'Băm thịt, bắp cải, nấm làm nhân, gói thành 6 cái', 'Áp chảo đáy vàng, thêm nước, đậy nắp hấp 6–8 phút cho nhân nấu chín hẳn']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'heo', so_phut = 45, cac_buoc = array['Nhào bột mì với nước, cán thành vỏ mỏng', 'Băm thịt, bắp cải, nấm làm nhân, gói thành 6 cái', 'Áp chảo đáy vàng, thêm nước, đậy nắp hấp 6–8 phút cho nhân nấu chín hẳn']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Thịt heo', 1::numeric), ('Bắp cải', 0.5::numeric), ('Bột mì', 0::numeric), ('Nấm', 0.3::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Gyoza nhân thịt heo'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Cơm gạo lứt ức gà áp chảo bông cải' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Cơm gạo lứt ức gà áp chảo bông cải'; end if;
  select id into rid from public.recipes where ten = 'Cơm gạo lứt ức gà áp chảo bông cải' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ga', 25, array['Ức gà ướp muối tiêu 10 phút', 'Áp chảo mỗi mặt 5–6 phút cho nấu chín hẳn', 'Luộc bông cải, xếp hộp cùng cơm gạo lứt']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ga', so_phut = 25, cac_buoc = array['Ức gà ướp muối tiêu 10 phút', 'Áp chảo mỗi mặt 5–6 phút cho nấu chín hẳn', 'Luộc bông cải, xếp hộp cùng cơm gạo lứt']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Gạo lứt nấu chín', 1::numeric), ('Ức gà', 1.5::numeric), ('Bông cải xanh', 1::numeric), ('Dầu ăn', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Cơm gạo lứt ức gà áp chảo bông cải'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Ức gà áp chảo khoai lang dưa leo' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Ức gà áp chảo khoai lang dưa leo'; end if;
  select id into rid from public.recipes where ten = 'Ức gà áp chảo khoai lang dưa leo' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ga', 30, array['Luộc hoặc hấp khoai lang 20 phút', 'Áp chảo ức gà mỗi mặt 5–6 phút cho nấu chín hẳn', 'Dưa leo cắt lát, xếp hộp']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ga', so_phut = 30, cac_buoc = array['Luộc hoặc hấp khoai lang 20 phút', 'Áp chảo ức gà mỗi mặt 5–6 phút cho nấu chín hẳn', 'Dưa leo cắt lát, xếp hộp']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Ức gà', 1.5::numeric), ('Khoai lang', 1.5::numeric), ('Dưa leo', 1::numeric), ('Dầu ăn', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Ức gà áp chảo khoai lang dưa leo'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Cá hồi áp chảo khoai lang bông cải' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Cá hồi áp chảo khoai lang bông cải'; end if;
  select id into rid from public.recipes where ten = 'Cá hồi áp chảo khoai lang bông cải' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ca', 30, array['Hấp khoai lang 20 phút', 'Áp chảo cá hồi mặt da 4 phút, lật 3 phút cho nấu chín hẳn', 'Luộc bông cải, xếp dĩa']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ca', so_phut = 30, cac_buoc = array['Hấp khoai lang 20 phút', 'Áp chảo cá hồi mặt da 4 phút, lật 3 phút cho nấu chín hẳn', 'Luộc bông cải, xếp dĩa']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Cá hồi', 1.5::numeric), ('Khoai lang', 1.5::numeric), ('Bông cải xanh', 1::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 3 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Cá hồi áp chảo khoai lang bông cải'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Salad cá ngừ trứng luộc' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Salad cá ngừ trứng luộc'; end if;
  select id into rid from public.recipes where ten = 'Salad cá ngừ trứng luộc' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ca', 15, array['Luộc trứng 10 phút, bóc vỏ, cắt múi', 'Rửa xà lách, cà chua cắt múi', 'Cho cá ngừ để ráo lên trên, rưới dầu ô liu']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ca', so_phut = 15, cac_buoc = array['Luộc trứng 10 phút, bóc vỏ, cắt múi', 'Rửa xà lách, cà chua cắt múi', 'Cho cá ngừ để ráo lên trên, rưới dầu ô liu']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Cá ngừ ngâm nước', 1::numeric), ('Xà lách', 1::numeric), ('Cà chua', 1::numeric), ('Trứng gà', 1::numeric), ('Dầu ô liu', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 5 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Salad cá ngừ trứng luộc'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Bò xào bông cải gạo lứt' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Bò xào bông cải gạo lứt'; end if;
  select id into rid from public.recipes where ten = 'Bò xào bông cải gạo lứt' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'bo', 20, array['Bò thái mỏng, ướp tiêu tỏi 10 phút', 'Trụng bông cải 2 phút', 'Xào bò lửa lớn cho nấu chín hẳn, cho bông cải vào đảo đều', 'Xếp hộp cùng cơm gạo lứt']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'bo', so_phut = 20, cac_buoc = array['Bò thái mỏng, ướp tiêu tỏi 10 phút', 'Trụng bông cải 2 phút', 'Xào bò lửa lớn cho nấu chín hẳn, cho bông cải vào đảo đều', 'Xếp hộp cùng cơm gạo lứt']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Bò nạc', 1.5::numeric), ('Bông cải xanh', 1::numeric), ('Gạo lứt nấu chín', 1::numeric), ('Dầu ăn', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Bò xào bông cải gạo lứt'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Yến mạch sữa tươi chuối trứng luộc' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Yến mạch sữa tươi chuối trứng luộc'; end if;
  select id into rid from public.recipes where ten = 'Yến mạch sữa tươi chuối trứng luộc' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'trung', 10, array['Luộc trứng 10 phút', 'Nấu yến mạch với sữa 3–4 phút', 'Thêm chuối cắt lát, ăn kèm trứng']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'trung', so_phut = 10, cac_buoc = array['Luộc trứng 10 phút', 'Nấu yến mạch với sữa 3–4 phút', 'Thêm chuối cắt lát, ăn kèm trứng']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Yến mạch', 1::numeric), ('Sữa tươi không đường', 1::numeric), ('Chuối', 1::numeric), ('Trứng gà', 2::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Yến mạch sữa tươi chuối trứng luộc'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Overnight oats sữa chua Hy Lạp chuối' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Overnight oats sữa chua Hy Lạp chuối'; end if;
  select id into rid from public.recipes where ten = 'Overnight oats sữa chua Hy Lạp chuối' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'chay', 5, array['Trộn yến mạch, sữa chua và sữa trong hũ', 'Đậy nắp, để tủ lạnh qua đêm', 'Sáng thêm chuối cắt lát']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'chay', so_phut = 5, cac_buoc = array['Trộn yến mạch, sữa chua và sữa trong hũ', 'Đậy nắp, để tủ lạnh qua đêm', 'Sáng thêm chuối cắt lát']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Yến mạch', 1::numeric), ('Sữa chua Hy Lạp không đường', 1::numeric), ('Chuối', 1::numeric), ('Sữa tươi không đường', 0.5::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Overnight oats sữa chua Hy Lạp chuối'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Overnight oats whey chuối' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Overnight oats whey chuối'; end if;
  select id into rid from public.recipes where ten = 'Overnight oats whey chuối' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'chay', 5, array['Lắc whey với sữa cho tan', 'Trộn với yến mạch trong ly, để tủ lạnh qua đêm', 'Sáng thêm chuối cắt lát']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'chay', so_phut = 5, cac_buoc = array['Lắc whey với sữa cho tan', 'Trộn với yến mạch trong ly, để tủ lạnh qua đêm', 'Sáng thêm chuối cắt lát']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Yến mạch', 1::numeric), ('Whey protein', 1::numeric), ('Sữa tươi không đường', 1::numeric), ('Chuối', 1::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Overnight oats whey chuối'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Tôm áp chảo bún gạo lứt xà lách' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Tôm áp chảo bún gạo lứt xà lách'; end if;
  select id into rid from public.recipes where ten = 'Tôm áp chảo bún gạo lứt xà lách' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'tom', 20, array['Tôm bóc vỏ, ướp muối tiêu', 'Áp chảo 2–3 phút mỗi mặt cho nấu chín hẳn', 'Trụng bún, xếp tô cùng xà lách và tôm']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'tom', so_phut = 20, cac_buoc = array['Tôm bóc vỏ, ướp muối tiêu', 'Áp chảo 2–3 phút mỗi mặt cho nấu chín hẳn', 'Trụng bún, xếp tô cùng xà lách và tôm']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Tôm', 1.5::numeric), ('Bún gạo lứt', 1::numeric), ('Xà lách', 1::numeric), ('Dầu ô liu', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Tôm áp chảo bún gạo lứt xà lách'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Đậu hũ áp chảo bông cải gạo lứt' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Đậu hũ áp chảo bông cải gạo lứt'; end if;
  select id into rid from public.recipes where ten = 'Đậu hũ áp chảo bông cải gạo lứt' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'chay', 20, array['Đậu hũ cắt miếng, thấm khô', 'Áp chảo vàng các mặt', 'Luộc bông cải, xếp hộp cùng cơm gạo lứt']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'chay', so_phut = 20, cac_buoc = array['Đậu hũ cắt miếng, thấm khô', 'Áp chảo vàng các mặt', 'Luộc bông cải, xếp hộp cùng cơm gạo lứt']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Đậu hũ trắng', 1.5::numeric), ('Bông cải xanh', 1::numeric), ('Gạo lứt nấu chín', 1::numeric), ('Dầu ăn', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Đậu hũ áp chảo bông cải gạo lứt'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Bánh mì nguyên cám ức gà trứng' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Bánh mì nguyên cám ức gà trứng'; end if;
  select id into rid from public.recipes where ten = 'Bánh mì nguyên cám ức gà trứng' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ga', 20, array['Áp chảo ức gà mỗi mặt 5 phút cho nấu chín hẳn, thái lát', 'Chiên trứng chín hẳn', 'Kẹp gà, trứng, xà lách, cà chua vào bánh mì']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ga', so_phut = 20, cac_buoc = array['Áp chảo ức gà mỗi mặt 5 phút cho nấu chín hẳn, thái lát', 'Chiên trứng chín hẳn', 'Kẹp gà, trứng, xà lách, cà chua vào bánh mì']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Bánh mì nguyên cám', 1::numeric), ('Ức gà', 1::numeric), ('Trứng gà', 1::numeric), ('Xà lách', 0.3::numeric), ('Cà chua', 0.5::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 5 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Bánh mì nguyên cám ức gà trứng'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Salad ức gà khoai lang' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Salad ức gà khoai lang'; end if;
  select id into rid from public.recipes where ten = 'Salad ức gà khoai lang' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ga', 30, array['Hấp khoai lang 20 phút, cắt miếng', 'Áp chảo ức gà mỗi mặt 5–6 phút cho nấu chín hẳn, thái lát', 'Trộn với xà lách, cà chua, rưới dầu ô liu']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ga', so_phut = 30, cac_buoc = array['Hấp khoai lang 20 phút, cắt miếng', 'Áp chảo ức gà mỗi mặt 5–6 phút cho nấu chín hẳn, thái lát', 'Trộn với xà lách, cà chua, rưới dầu ô liu']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Ức gà', 1.5::numeric), ('Xà lách', 1::numeric), ('Khoai lang', 1::numeric), ('Cà chua', 1::numeric), ('Dầu ô liu', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 5 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Salad ức gà khoai lang'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Bún gạo lứt trộn ức gà xà lách' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Bún gạo lứt trộn ức gà xà lách'; end if;
  select id into rid from public.recipes where ten = 'Bún gạo lứt trộn ức gà xà lách' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ga', 25, array['Luộc ức gà 15 phút cho nấu chín hẳn, xé nhỏ', 'Trụng bún gạo lứt', 'Trộn bún, gà, xà lách, cà chua với dầu ô liu']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ga', so_phut = 25, cac_buoc = array['Luộc ức gà 15 phút cho nấu chín hẳn, xé nhỏ', 'Trụng bún gạo lứt', 'Trộn bún, gà, xà lách, cà chua với dầu ô liu']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Bún gạo lứt', 1::numeric), ('Ức gà', 1.5::numeric), ('Xà lách', 1::numeric), ('Cà chua', 1::numeric), ('Dầu ô liu', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 5 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Bún gạo lứt trộn ức gà xà lách'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Cơm gạo lứt ức gà bông cải (bulking)' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Cơm gạo lứt ức gà bông cải (bulking)'; end if;
  select id into rid from public.recipes where ten = 'Cơm gạo lứt ức gà bông cải (bulking)' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ga', 25, array['Ức gà ướp muối tiêu 10 phút', 'Áp chảo mỗi mặt 6 phút cho nấu chín hẳn', 'Luộc bông cải, xếp hộp lớn cùng 2 chén cơm gạo lứt']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ga', so_phut = 25, cac_buoc = array['Ức gà ướp muối tiêu 10 phút', 'Áp chảo mỗi mặt 6 phút cho nấu chín hẳn', 'Luộc bông cải, xếp hộp lớn cùng 2 chén cơm gạo lứt']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Gạo lứt nấu chín', 2::numeric), ('Ức gà', 2::numeric), ('Bông cải xanh', 1::numeric), ('Dầu ăn', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Cơm gạo lứt ức gà bông cải (bulking)'; end if;
end $$;
do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = 'Cá phi lê áp chảo gạo lứt rau' and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', 'Cá phi lê áp chảo gạo lứt rau'; end if;
  select id into rid from public.recipes where ten = 'Cá phi lê áp chảo gạo lứt rau' and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, 'ca', 20, array['Cá thấm khô, ướp muối tiêu', 'Áp chảo mỗi mặt 3–4 phút cho nấu chín hẳn', 'Luộc bông cải, xếp hộp cùng cơm gạo lứt']::text[], 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = 'ca', so_phut = 20, cac_buoc = array['Cá thấm khô, ướp muối tiêu', 'Áp chảo mỗi mặt 3–4 phút cho nấu chín hẳn', 'Luộc bông cải, xếp hộp cùng cơm gạo lứt']::text[]
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ('Cá phi lê thịt trắng', 1.5::numeric), ('Gạo lứt nấu chín', 1::numeric), ('Bông cải xanh', 1::numeric), ('Dầu ăn', 0::numeric)) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', 'Cá phi lê áp chảo gạo lứt rau'; end if;
end $$;
commit;
