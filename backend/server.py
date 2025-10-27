from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import qrcode
import io
import base64
from PIL import Image

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'campus_pulse_secret_key_2025')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 168  # 7 days

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Admin credentials
ADMIN_EMAIL = "sgrscsurya@gmail.com"
ADMIN_PASSWORD_HASH = bcrypt.hashpw("Suryaganesh143$".encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

# Models
class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: str  # admin, student, organizer

class UserCreate(UserBase):
    password: str

class User(UserBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    approved: bool = False
    profile_image: Optional[str] = None
    created_at: datetime

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    token: str
    user: User

class PasswordChange(BaseModel):
    current_password: str
    new_password: str

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    profile_image: Optional[str] = None

class CategoryBase(BaseModel):
    name: str
    description: str
    icon: str

class Category(CategoryBase):
    model_config = ConfigDict(extra="ignore")
    id: str

class EventBase(BaseModel):
    title: str
    description: str
    category: str
    date: str
    time: str
    location: str
    capacity: int
    rules: Optional[str] = None
    image_url: Optional[str] = None

class EventCreate(EventBase):
    pass

class Event(EventBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    organizer_id: str
    organizer_name: str
    approved: bool = False
    registered_count: int = 0
    created_at: datetime

class RegistrationBase(BaseModel):
    event_id: str

class Registration(RegistrationBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    user_name: str
    user_email: str
    qr_code: str
    registered_at: datetime
    checked_in: bool = False

class FeedbackBase(BaseModel):
    event_id: str
    rating: int
    comment: str

class Feedback(FeedbackBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    user_name: str
    created_at: datetime

class ApprovalAction(BaseModel):
    approved: bool

class CheckInRequest(BaseModel):
    qr_code: str

# Utility Functions
def create_jwt_token(user_id: str, email: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_jwt_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = verify_jwt_token(token)
    user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

async def get_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

async def get_organizer_user(current_user: User = Depends(get_current_user)):
    if current_user.role not in ["organizer", "admin"]:
        raise HTTPException(status_code=403, detail="Organizer access required")
    return current_user

def generate_qr_code(data: str) -> str:
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    img_base64 = base64.b64encode(buffer.getvalue()).decode()
    return f"data:image/png;base64,{img_base64}"

# Initialize admin account
@app.on_event("startup")
async def startup_event():
    admin_exists = await db.users.find_one({"email": ADMIN_EMAIL})
    if not admin_exists:
        admin_user = {
            "id": str(uuid.uuid4()),
            "email": ADMIN_EMAIL,
            "name": "Admin",
            "password": ADMIN_PASSWORD_HASH,
            "role": "admin",
            "approved": True,
            "profile_image": None,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(admin_user)
        logger.info("Admin account initialized")
    
    # Initialize default categories
    categories_count = await db.categories.count_documents({})
    if categories_count == 0:
        default_categories = [
            {"id": str(uuid.uuid4()), "name": "Technology", "description": "Tech talks, hackathons, workshops", "icon": "Laptop"},
            {"id": str(uuid.uuid4()), "name": "Sports", "description": "Athletic events and competitions", "icon": "Trophy"},
            {"id": str(uuid.uuid4()), "name": "Arts & Culture", "description": "Music, dance, drama, exhibitions", "icon": "Palette"},
            {"id": str(uuid.uuid4()), "name": "Academic", "description": "Seminars, conferences, lectures", "icon": "GraduationCap"},
            {"id": str(uuid.uuid4()), "name": "Social", "description": "Networking, parties, celebrations", "icon": "Users"},
            {"id": str(uuid.uuid4()), "name": "Workshops", "description": "Hands-on learning sessions", "icon": "Wrench"}
        ]
        await db.categories.insert_many(default_categories)
        logger.info("Default categories initialized")

# Auth Endpoints
@api_router.post("/auth/signup", response_model=TokenResponse)
async def signup(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Hash password
    password_hash = bcrypt.hashpw(user_data.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    # Create user
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "password": password_hash,
        "role": user_data.role,
        "approved": user_data.role == "student",  # Auto-approve students
        "profile_image": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user)
    
    # For students, return token. For organizers, they need approval
    if user_data.role == "student":
        token = create_jwt_token(user_id, user_data.email, user_data.role)
        user_response = User(**{k: v for k, v in user.items() if k != 'password'})
        return TokenResponse(token=token, user=user_response)
    else:
        # Return a temporary token that indicates pending approval
        user_response = User(**{k: v for k, v in user.items() if k != 'password'})
        return TokenResponse(token="", user=user_response)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(login_data: UserLogin):
    # Check for admin
    if login_data.email == ADMIN_EMAIL:
        if bcrypt.checkpw(login_data.password.encode('utf-8'), ADMIN_PASSWORD_HASH.encode('utf-8')):
            admin_user = await db.users.find_one({"email": ADMIN_EMAIL}, {"_id": 0})
            token = create_jwt_token(admin_user['id'], ADMIN_EMAIL, "admin")
            user_response = User(**{k: v for k, v in admin_user.items() if k != 'password'})
            return TokenResponse(token=token, user=user_response)
    
    # Check regular user
    user = await db.users.find_one({"email": login_data.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password
    if not bcrypt.checkpw(login_data.password.encode('utf-8'), user['password'].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check if approved (for organizers)
    if user['role'] == 'organizer' and not user.get('approved', False):
        raise HTTPException(status_code=403, detail="Your account is pending admin approval")
    
    token = create_jwt_token(user['id'], user['email'], user['role'])
    user_response = User(**{k: v for k, v in user.items() if k != 'password'})
    return TokenResponse(token=token, user=user_response)

# User Management
@api_router.get("/users/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.put("/users/me", response_model=User)
async def update_profile(profile_data: ProfileUpdate, current_user: User = Depends(get_current_user)):
    update_data = {k: v for k, v in profile_data.model_dump().items() if v is not None}
    if update_data:
        await db.users.update_one({"id": current_user.id}, {"$set": update_data})
    
    updated_user = await db.users.find_one({"id": current_user.id}, {"_id": 0})
    return User(**{k: v for k, v in updated_user.items() if k != 'password'})

@api_router.post("/users/me/change-password")
async def change_password(password_data: PasswordChange, current_user: User = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user.id})
    
    # Verify current password
    if not bcrypt.checkpw(password_data.current_password.encode('utf-8'), user['password'].encode('utf-8')):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    
    # Hash new password
    new_password_hash = bcrypt.hashpw(password_data.new_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    await db.users.update_one({"id": current_user.id}, {"$set": {"password": new_password_hash}})
    
    return {"message": "Password changed successfully"}

@api_router.post("/users/upload-profile-image")
async def upload_profile_image(image: str, current_user: User = Depends(get_current_user)):
    await db.users.update_one({"id": current_user.id}, {"$set": {"profile_image": image}})
    return {"message": "Profile image updated", "image_url": image}

# Admin: User Management
@api_router.get("/admin/pending-organizers", response_model=List[User])
async def get_pending_organizers(admin: User = Depends(get_admin_user)):
    users = await db.users.find({"role": "organizer", "approved": False}, {"_id": 0}).to_list(1000)
    return [User(**{k: v for k, v in user.items() if k != 'password'}) for user in users]

@api_router.put("/admin/approve-organizer/{user_id}")
async def approve_organizer(user_id: str, action: ApprovalAction, admin: User = Depends(get_admin_user)):
    result = await db.users.update_one({"id": user_id}, {"$set": {"approved": action.approved}})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Organizer approval status updated"}

@api_router.get("/admin/users", response_model=List[User])
async def get_all_users(admin: User = Depends(get_admin_user)):
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    return [User(**{k: v for k, v in user.items() if k != 'password'}) for user in users]

# Categories
@api_router.get("/categories", response_model=List[Category])
async def get_categories():
    categories = await db.categories.find({}, {"_id": 0}).to_list(1000)
    return [Category(**cat) for cat in categories]

@api_router.post("/categories", response_model=Category)
async def create_category(category: CategoryBase, admin: User = Depends(get_admin_user)):
    category_dict = category.model_dump()
    category_dict['id'] = str(uuid.uuid4())
    await db.categories.insert_one(category_dict)
    return Category(**category_dict)

# Events
@api_router.get("/events", response_model=List[Event])
async def get_events(approved_only: bool = True):
    query = {"approved": True} if approved_only else {}
    events = await db.events.find(query, {"_id": 0}).to_list(1000)
    for event in events:
        if isinstance(event.get('created_at'), str):
            event['created_at'] = datetime.fromisoformat(event['created_at'])
    return [Event(**event) for event in events]

@api_router.get("/events/{event_id}", response_model=Event)
async def get_event(event_id: str):
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if isinstance(event.get('created_at'), str):
        event['created_at'] = datetime.fromisoformat(event['created_at'])
    return Event(**event)

@api_router.post("/events", response_model=Event)
async def create_event(event_data: EventCreate, current_user: User = Depends(get_organizer_user)):
    event_dict = event_data.model_dump()
    event_dict['id'] = str(uuid.uuid4())
    event_dict['organizer_id'] = current_user.id
    event_dict['organizer_name'] = current_user.name
    event_dict['approved'] = current_user.role == "admin"
    event_dict['registered_count'] = 0
    event_dict['created_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.events.insert_one(event_dict)
    event_dict['created_at'] = datetime.fromisoformat(event_dict['created_at'])
    return Event(**event_dict)

@api_router.put("/events/{event_id}", response_model=Event)
async def update_event(event_id: str, event_data: EventCreate, current_user: User = Depends(get_organizer_user)):
    event = await db.events.find_one({"id": event_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    if event['organizer_id'] != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to update this event")
    
    update_data = event_data.model_dump()
    await db.events.update_one({"id": event_id}, {"$set": update_data})
    
    updated_event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if isinstance(updated_event.get('created_at'), str):
        updated_event['created_at'] = datetime.fromisoformat(updated_event['created_at'])
    return Event(**updated_event)

@api_router.delete("/events/{event_id}")
async def delete_event(event_id: str, current_user: User = Depends(get_organizer_user)):
    event = await db.events.find_one({"id": event_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    if event['organizer_id'] != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to delete this event")
    
    await db.events.delete_one({"id": event_id})
    await db.registrations.delete_many({"event_id": event_id})
    return {"message": "Event deleted successfully"}

@api_router.get("/events/organizer/my-events", response_model=List[Event])
async def get_my_events(current_user: User = Depends(get_organizer_user)):
    events = await db.events.find({"organizer_id": current_user.id}, {"_id": 0}).to_list(1000)
    for event in events:
        if isinstance(event.get('created_at'), str):
            event['created_at'] = datetime.fromisoformat(event['created_at'])
    return [Event(**event) for event in events]

# Admin: Event Approval
@api_router.get("/admin/pending-events", response_model=List[Event])
async def get_pending_events(admin: User = Depends(get_admin_user)):
    events = await db.events.find({"approved": False}, {"_id": 0}).to_list(1000)
    for event in events:
        if isinstance(event.get('created_at'), str):
            event['created_at'] = datetime.fromisoformat(event['created_at'])
    return [Event(**event) for event in events]

@api_router.put("/admin/approve-event/{event_id}")
async def approve_event(event_id: str, action: ApprovalAction, admin: User = Depends(get_admin_user)):
    result = await db.events.update_one({"id": event_id}, {"$set": {"approved": action.approved}})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"message": "Event approval status updated"}

# Registrations
@api_router.post("/registrations", response_model=Registration)
async def register_for_event(registration_data: RegistrationBase, current_user: User = Depends(get_current_user)):
    # Check if event exists
    event = await db.events.find_one({"id": registration_data.event_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Check if already registered
    existing = await db.registrations.find_one({"event_id": registration_data.event_id, "user_id": current_user.id})
    if existing:
        raise HTTPException(status_code=400, detail="Already registered for this event")
    
    # Check capacity
    if event['registered_count'] >= event['capacity']:
        raise HTTPException(status_code=400, detail="Event is at full capacity")
    
    # Create registration
    registration_id = str(uuid.uuid4())
    qr_data = f"{registration_id}:{current_user.id}:{registration_data.event_id}"
    qr_code = generate_qr_code(qr_data)
    
    registration = {
        "id": registration_id,
        "event_id": registration_data.event_id,
        "user_id": current_user.id,
        "user_name": current_user.name,
        "user_email": current_user.email,
        "qr_code": qr_code,
        "registered_at": datetime.now(timezone.utc).isoformat(),
        "checked_in": False
    }
    
    await db.registrations.insert_one(registration)
    await db.events.update_one({"id": registration_data.event_id}, {"$inc": {"registered_count": 1}})
    
    registration['registered_at'] = datetime.fromisoformat(registration['registered_at'])
    return Registration(**registration)

@api_router.get("/registrations/my-registrations", response_model=List[Registration])
async def get_my_registrations(current_user: User = Depends(get_current_user)):
    registrations = await db.registrations.find({"user_id": current_user.id}, {"_id": 0}).to_list(1000)
    for reg in registrations:
        if isinstance(reg.get('registered_at'), str):
            reg['registered_at'] = datetime.fromisoformat(reg['registered_at'])
    return [Registration(**reg) for reg in registrations]

@api_router.get("/registrations/event/{event_id}", response_model=List[Registration])
async def get_event_registrations(event_id: str, current_user: User = Depends(get_organizer_user)):
    # Verify organizer owns this event or is admin
    event = await db.events.find_one({"id": event_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    if event['organizer_id'] != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    registrations = await db.registrations.find({"event_id": event_id}, {"_id": 0}).to_list(1000)
    for reg in registrations:
        if isinstance(reg.get('registered_at'), str):
            reg['registered_at'] = datetime.fromisoformat(reg['registered_at'])
    return [Registration(**reg) for reg in registrations]

@api_router.post("/registrations/check-in")
async def check_in_attendee(check_in: CheckInRequest, current_user: User = Depends(get_organizer_user)):
    # Decode QR code: registration_id:user_id:event_id
    try:
        parts = check_in.qr_code.split(':')
        if len(parts) != 3:
            raise HTTPException(status_code=400, detail="Invalid QR code")
        
        registration_id, user_id, event_id = parts
        
        # Verify registration
        registration = await db.registrations.find_one({"id": registration_id})
        if not registration:
            raise HTTPException(status_code=404, detail="Registration not found")
        
        # Verify organizer owns this event
        event = await db.events.find_one({"id": event_id})
        if event['organizer_id'] != current_user.id and current_user.role != "admin":
            raise HTTPException(status_code=403, detail="Not authorized")
        
        # Update check-in status
        await db.registrations.update_one({"id": registration_id}, {"$set": {"checked_in": True}})
        
        return {"message": "Check-in successful", "user_name": registration['user_name']}
    except Exception as e:
        raise HTTPException(status_code=400, detail="Invalid QR code format")

# Feedback
@api_router.post("/feedback", response_model=Feedback)
async def create_feedback(feedback_data: FeedbackBase, current_user: User = Depends(get_current_user)):
    # Check if user registered for event
    registration = await db.registrations.find_one({"event_id": feedback_data.event_id, "user_id": current_user.id})
    if not registration:
        raise HTTPException(status_code=400, detail="You must register for the event to leave feedback")
    
    # Check if already left feedback
    existing = await db.feedback.find_one({"event_id": feedback_data.event_id, "user_id": current_user.id})
    if existing:
        raise HTTPException(status_code=400, detail="You have already left feedback for this event")
    
    feedback = {
        "id": str(uuid.uuid4()),
        "event_id": feedback_data.event_id,
        "user_id": current_user.id,
        "user_name": current_user.name,
        "rating": feedback_data.rating,
        "comment": feedback_data.comment,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.feedback.insert_one(feedback)
    feedback['created_at'] = datetime.fromisoformat(feedback['created_at'])
    return Feedback(**feedback)

@api_router.get("/feedback/event/{event_id}", response_model=List[Feedback])
async def get_event_feedback(event_id: str):
    feedback_list = await db.feedback.find({"event_id": event_id}, {"_id": 0}).to_list(1000)
    for fb in feedback_list:
        if isinstance(fb.get('created_at'), str):
            fb['created_at'] = datetime.fromisoformat(fb['created_at'])
    return [Feedback(**fb) for fb in feedback_list]

# Analytics
@api_router.get("/analytics/admin")
async def get_admin_analytics(admin: User = Depends(get_admin_user)):
    total_users = await db.users.count_documents({})
    total_students = await db.users.count_documents({"role": "student"})
    total_organizers = await db.users.count_documents({"role": "organizer", "approved": True})
    pending_organizers = await db.users.count_documents({"role": "organizer", "approved": False})
    
    total_events = await db.events.count_documents({})
    approved_events = await db.events.count_documents({"approved": True})
    pending_events = await db.events.count_documents({"approved": False})
    
    total_registrations = await db.registrations.count_documents({})
    total_checkins = await db.registrations.count_documents({"checked_in": True})
    
    # Category-wise event count
    categories = await db.categories.find({}, {"_id": 0}).to_list(1000)
    category_stats = []
    for cat in categories:
        count = await db.events.count_documents({"category": cat['name'], "approved": True})
        category_stats.append({"category": cat['name'], "count": count})
    
    return {
        "users": {
            "total": total_users,
            "students": total_students,
            "organizers": total_organizers,
            "pending_organizers": pending_organizers
        },
        "events": {
            "total": total_events,
            "approved": approved_events,
            "pending": pending_events
        },
        "registrations": {
            "total": total_registrations,
            "checked_in": total_checkins
        },
        "category_stats": category_stats
    }

@api_router.get("/analytics/organizer")
async def get_organizer_analytics(current_user: User = Depends(get_organizer_user)):
    total_events = await db.events.count_documents({"organizer_id": current_user.id})
    approved_events = await db.events.count_documents({"organizer_id": current_user.id, "approved": True})
    
    # Get all events by organizer
    events = await db.events.find({"organizer_id": current_user.id}, {"_id": 0}).to_list(1000)
    event_ids = [e['id'] for e in events]
    
    total_registrations = await db.registrations.count_documents({"event_id": {"$in": event_ids}})
    total_checkins = await db.registrations.count_documents({"event_id": {"$in": event_ids}, "checked_in": True})
    
    # Event-wise registration count
    event_stats = []
    for event in events:
        reg_count = await db.registrations.count_documents({"event_id": event['id']})
        checkin_count = await db.registrations.count_documents({"event_id": event['id'], "checked_in": True})
        feedback_count = await db.feedback.count_documents({"event_id": event['id']})
        
        # Calculate average rating
        feedback_list = await db.feedback.find({"event_id": event['id']}, {"_id": 0}).to_list(1000)
        avg_rating = sum([fb['rating'] for fb in feedback_list]) / len(feedback_list) if feedback_list else 0
        
        event_stats.append({
            "event_id": event['id'],
            "event_title": event['title'],
            "registrations": reg_count,
            "check_ins": checkin_count,
            "feedback_count": feedback_count,
            "average_rating": round(avg_rating, 1)
        })
    
    return {
        "total_events": total_events,
        "approved_events": approved_events,
        "total_registrations": total_registrations,
        "total_checkins": total_checkins,
        "event_stats": event_stats
    }

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()