from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth import get_user_model

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data
        required = ("username", "email", "password")
        missing = [field for field in required if not data.get(field)]
        if missing:
            return Response({missing[0]: ["This field is required."]}, status=400)
        if get_user_model().objects.filter(username=data["username"]).exists():
            return Response({"username": ["A user with that username already exists."]}, status=400)
        user = get_user_model().objects.create_user(
            username=data["username"],
            email=data.get("email", ""),
            password=data["password"],
            user_type=data.get("user_type", "customer"),
        )
        return Response({"message": "Account created!"}, status=201)

class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh = request.data.get("refresh")
        if not refresh:
            return Response({"detail": "Refresh token is required."}, status=400)
        try:
            RefreshToken(refresh).blacklist()
        except Exception:
            return Response({"detail": "Invalid refresh token."}, status=400)
        return Response(status=205)

class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            "id": request.user.id,
            "username": request.user.username,
            "email": request.user.email,
            "user_type": request.user.user_type,
        })
