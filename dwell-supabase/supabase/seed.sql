-- Demo data. All sample users share the password: Password123!
-- Local: runs automatically with `supabase db reset`. Hosted: paste into the SQL editor (it creates auth users too).
-- Admin is promoted by hand at the bottom, exactly as the plan says.
do $$ declare u record; begin
for u in select * from (values
 ('aaaaaaaa-0000-0000-0000-000000000001'::uuid,'tunde@dwell.test','Tunde Adeyemi','+2348031110001','renter',null),
 ('aaaaaaaa-0000-0000-0000-000000000002','ada@dwell.test','Ada Okafor','+2348031110002','renter',null),
 ('bbbbbbbb-0000-0000-0000-000000000001','bola@dwell.test','Mrs Bola Ajayi','+2348031110003','lister','landlord'),
 ('bbbbbbbb-0000-0000-0000-000000000002','ade@dwell.test','Ade Johnson','+2348031110004','lister','agent'),
 ('bbbbbbbb-0000-0000-0000-000000000003','kunle@dwell.test','Kunle Bakare','+2348031110005','lister','agent'),
 ('cccccccc-0000-0000-0000-000000000001','admin@dwell.test','Dwell Admin','+2348031110006','renter',null)) as t(id,email,name,phone,role,ltype)
loop
  insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change,email_change_token_new)
  values(u.id,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',u.email,extensions.crypt('Password123!',extensions.gen_salt('bf')),now(),
   '{"provider":"email","providers":["email"]}',jsonb_build_object('full_name',u.name,'phone',u.phone,'role',u.role,'lister_type',u.ltype),now(),now(),'','','','');
  insert into auth.identities(user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
  values(u.id,jsonb_build_object('sub',u.id::text,'email',u.email),'email',u.id::text,now(),now(),now());
end loop; end $$;

update profiles set role='admin', verification='verified' where id='cccccccc-0000-0000-0000-000000000001';
update profiles set verification='verified' where id in ('bbbbbbbb-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002');
update profiles set verification='pending' where id='bbbbbbbb-0000-0000-0000-000000000003';

insert into verification_requests(user_id,id_doc_path,authority_doc_path,owner_phone,status) values
 ('bbbbbbbb-0000-0000-0000-000000000002','mock/ade-id.png','mock/ade-owner-letter.pdf','+2348031119999','verified'),
 ('bbbbbbbb-0000-0000-0000-000000000003','mock/kunle-id.png','mock/kunle-owner-letter.pdf','+2348031118888','pending');

insert into properties(id,lister_id,title,area,description,facilities,lat,lng,status,is_sample) values
 ('dddddddd-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001','Sunrise Lodge','Campus Gate','Tiled self-contain five minutes from the main gate. Quiet compound with a gateman.','{Water,Prepaid meter,Fenced compound,Gateman}',7.5167,4.5253,'approved',true),
 ('dddddddd-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000001','Mayfair Court','Mayfair','Clean rooms and a two-bedroom flat in a gated court with steady water.','{Water,Prepaid meter,Parking,Gated}',7.4905,4.5440,'approved',true),
 ('dddddddd-0000-0000-0000-000000000003','bbbbbbbb-0000-0000-0000-000000000002','Asherifa Heights','Asherifa','Modern self-contain, tiled floors, own kitchen and bathroom.','{Water,Tiled,Own kitchen,Borehole}',7.4830,4.5600,'approved',true),
 ('dddddddd-0000-0000-0000-000000000004','bbbbbbbb-0000-0000-0000-000000000002','Parakin Villa','Parakin','Affordable single room for students, shared kitchen, close to the bus stop.','{Water,Shared kitchen,Prepaid meter}',7.5010,4.5190,'approved',true),
 ('dddddddd-0000-0000-0000-000000000005','bbbbbbbb-0000-0000-0000-000000000003','Lagere Terrace','Lagere','New listing waiting for admin approval.','{Water}',7.4870,4.5700,'pending',true);

insert into rooms(id,property_id,type,rent,agent_fee,caution_fee,status) values
 ('eeeeeeee-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000001','Self-contain',150000,15000,15000,'booked'),
 ('eeeeeeee-0000-0000-0000-000000000002','dddddddd-0000-0000-0000-000000000002','Single room',100000,10000,10000,'available'),
 ('eeeeeeee-0000-0000-0000-000000000003','dddddddd-0000-0000-0000-000000000002','Flat',250000,25000,25000,'available'),
 ('eeeeeeee-0000-0000-0000-000000000004','dddddddd-0000-0000-0000-000000000003','Self-contain',150000,15000,15000,'booked'),
 ('eeeeeeee-0000-0000-0000-000000000005','dddddddd-0000-0000-0000-000000000004','Single room',90000,9000,9000,'available'),
 ('eeeeeeee-0000-0000-0000-000000000006','dddddddd-0000-0000-0000-000000000005','Single room',80000,8000,8000,'available');

insert into property_images(property_id,path,position)
select p.id,'https://images.unsplash.com/photo-'||i.img||'?auto=format&fit=crop&w=900&q=70',i.pos from properties p
join (values ('dddddddd-0000-0000-0000-000000000001'::uuid,'1522708323590-d24dbb6b0267',0),('dddddddd-0000-0000-0000-000000000001','1493809842364-78817add7ffb',1),
 ('dddddddd-0000-0000-0000-000000000002','1502672260266-1c1ef2d93688',0),('dddddddd-0000-0000-0000-000000000002','1560448204-e02f11c3d0e2',1),
 ('dddddddd-0000-0000-0000-000000000003','1555854877-bab0e564b8d5',0),('dddddddd-0000-0000-0000-000000000004','1493809842364-78817add7ffb',0),
 ('dddddddd-0000-0000-0000-000000000005','1522708323590-d24dbb6b0267',0)) i(pid,img,pos) on i.pid=p.id;

insert into conversations(id,room_id,renter_id,lister_id) values
 ('f0000000-0000-0000-0000-000000000001','eeeeeeee-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001'),
 ('f0000000-0000-0000-0000-000000000002','eeeeeeee-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000001');
insert into offers(id,conversation_id,proposer_id,amount,status,responded_at) values
 ('f1000000-0000-0000-0000-000000000001','f0000000-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000002',110000,'accepted',now());
insert into messages(conversation_id,sender_id,body,offer_id,created_at) values
 ('f0000000-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','Good afternoon ma, is the self-contain still free?',null,now()-interval '2 days'),
 ('f0000000-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001','Yes it is. You can come and see it tomorrow.',null,now()-interval '2 days'+interval '5 minutes'),
 ('f0000000-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000002','Hello, can you do a little better on the price?',null,now()-interval '1 day'),
 ('f0000000-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000002',null,'f1000000-0000-0000-0000-000000000001',now()-interval '1 day'+interval '1 minute'),
 ('f0000000-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000001','Okay, I accept your offer.',null,now()-interval '20 hours');

insert into bookings(id,room_id,renter_id,lister_id,offer_id,amount,status) values
 ('b0000000-0000-0000-0000-000000000001','eeeeeeee-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001',null,180000,'held'),
 ('b0000000-0000-0000-0000-000000000002','eeeeeeee-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000001',null,300000,'settled'),
 ('b0000000-0000-0000-0000-000000000003','eeeeeeee-0000-0000-0000-000000000004','aaaaaaaa-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002',null,180000,'disputed'),
 ('b0000000-0000-0000-0000-000000000004','eeeeeeee-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000001','f1000000-0000-0000-0000-000000000001',110000,'accepted');
insert into payments(booking_id,reference,amount,status) values
 ('b0000000-0000-0000-0000-000000000001','DWL-SEED-00000001',180000,'successful'),
 ('b0000000-0000-0000-0000-000000000002','DWL-SEED-00000002',300000,'successful'),
 ('b0000000-0000-0000-0000-000000000003','DWL-SEED-00000003',180000,'successful');
insert into disputes(booking_id,raised_by,reason) values ('b0000000-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000001','Agent said the key was not available when I got to the house.');
insert into reviews(booking_id,property_id,reviewer_id,rating,comment) values
 ('b0000000-0000-0000-0000-000000000002','dddddddd-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000002',5,'Exactly as described. I got my key before I released the money.');
